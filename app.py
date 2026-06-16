import urllib.request
import xml.etree.ElementTree as ET
import re
from datetime import datetime
from flask import Flask, render_template, jsonify, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# Simple in-memory cache to prevent hammering Google's servers
cache = {
    "data": None,
    "last_fetched": None
}

def strip_html_tags(html_str):
    if not html_str:
        return ""
    # Strip HTML tags
    text = re.sub(r'<[^>]+>', '', html_str)
    # Replace HTML entities
    text = text.replace("&nbsp;", " ").replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").replace("&quot;", '"')
    # Normalize spaces
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def fetch_and_parse_releases():
    req = urllib.request.Request(
        FEED_URL, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'}
    )
    with urllib.request.urlopen(req, timeout=12) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    
    releases = []
    
    for entry in root.findall('atom:entry', ns):
        date = entry.find('atom:title', ns).text
        entry_id = entry.find('atom:id', ns).text
        updated = entry.find('atom:updated', ns).text
        
        # Find proper alternate link or default link
        link_elem = entry.find('atom:link[@rel="alternate"]', ns)
        if link_elem is None:
            link_elem = entry.find('atom:link', ns)
        
        link = link_elem.attrib.get('href', '') if link_elem is not None else ''
        
        # Get content
        content_elem = entry.find('atom:content', ns)
        content_html = content_elem.text if content_elem is not None else ''
        
        # Split items inside a single entry by <h3>
        parts = re.split(r'(?i)<h3>(.*?)</h3>', content_html)
        
        if len(parts) <= 1:
            item_text = strip_html_tags(content_html)
            releases.append({
                "id": entry_id,
                "date": date,
                "updated": updated,
                "category": "Update",
                "html": content_html,
                "text": item_text,
                "link": link
            })
        else:
            item_idx = 0
            for i in range(1, len(parts), 2):
                category = parts[i].strip()
                html_part = parts[i+1].strip() if i+1 < len(parts) else ""
                
                if not html_part:
                    continue
                
                item_text = strip_html_tags(html_part)
                sub_id = f"{entry_id}#item-{item_idx}"
                item_idx += 1
                
                releases.append({
                    "id": sub_id,
                    "date": date,
                    "updated": updated,
                    "category": category,
                    "html": html_part,
                    "text": item_text,
                    "link": link
                })
                
    return releases

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/releases")
def api_releases():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    
    now = datetime.now()
    if not force_refresh and cache["data"] and cache["last_fetched"]:
        # If cache is less than 5 minutes old, return it
        time_diff = (now - cache["last_fetched"]).total_seconds()
        if time_diff < 300:
            return jsonify({
                "status": "success",
                "cached": True,
                "last_fetched": cache["last_fetched"].isoformat(),
                "data": cache["data"]
            })
            
    try:
        data = fetch_and_parse_releases()
        cache["data"] = data
        cache["last_fetched"] = now
        return jsonify({
            "status": "success",
            "cached": False,
            "last_fetched": now.isoformat(),
            "data": data
        })
    except Exception as e:
        # If fetch fails but we have cached data, return the stale cache as fallback
        if cache["data"]:
            return jsonify({
                "status": "warning",
                "message": f"Failed to fetch latest feed, showing cached data. Error: {str(e)}",
                "cached": True,
                "last_fetched": cache["last_fetched"].isoformat(),
                "data": cache["data"]
            })
        return jsonify({
            "status": "error",
            "message": f"Failed to fetch release notes: {str(e)}"
        }), 500

if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
