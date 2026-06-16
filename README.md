# BigQuery Release Notes Hub & Social Composer

A modern, fast, and visually premium web dashboard built with **Python Flask** and **Vanilla Web Technologies (HTML, CSS, JS)**. The app fetches the official Google Cloud BigQuery release notes Atom feed, parses and separates individual release updates, and offers an integrated tweet composer to instantly share updates to X (Twitter).

![Dashboard Preview](static/css/style.css) *Styling matches Google Cloud dark layouts with custom CSS animations and glassmorphism.*

---

## 🚀 Key Features

*   **Granular Release Splitting**: Automatically parses and divides daily release logs into separate, category-tagged items (e.g. *Feature*, *Issue*, *Changed*, *Resolved*).
*   **In-Memory API Caching**: Caches feed responses for 5 minutes. Bypasses requests dynamically with a `refresh=true` API query parameter to limit network hits.
*   **Dynamic Client Filters**: Generates category filter badges based on categories present in the feed. Includes a real-time keyword search bar.
*   **Interactive X (Twitter) Composer**: Populates a beautiful composer template with the item contents and source links. Tracks character budgets accounting for Twitter's 23-character t.co shortener rule.
*   **Resilient Design**: Serves stale cached files as a fallback if Google's Atom feed is unreachable.

---

## 🛠️ Project Structure

```text
├── app.py              # Flask backend server, XML/Atom parser & API logic
├── templates/
│   └── index.html      # Responsive dashboard skeleton and sharing modal
├── static/
│   ├── css/
│   │   └── style.css   # Theme styles, glassmorphic styling, and animations
│   └── js/
│       └── main.js     # API integration, UI filter controllers & tweet logic
├── .gitignore          # File ignores (venv, cache, IDE configurations)
└── README.md           # Project documentation
```

---

## 💻 Tech Stack

*   **Backend**: Python, Flask, `xml.etree.ElementTree`
*   **Frontend**: Plain HTML5, Vanilla CSS3 (Custom Variables, Backdrop-Filter), Vanilla ES6 JavaScript (Fetch API, DOM Events)

---

## ⚙️ Setup and Installation

### Prerequisites
Make sure you have Python 3.8+ and Git installed on your system.

### 1. Clone/Verify Workspace
Ensure your files are saved in your project workspace directory:
```powershell
# Check project files
ls
```

### 2. Initialize Virtual Environment & Install Dependencies
Create a virtual environment and install Flask:
```powershell
# Create venv
python -m venv venv

# Activate and install Flask (Windows)
.\venv\Scripts\pip.exe install Flask
```

### 3. Run the Server
Launch the development server:
```powershell
.\venv\Scripts\python.exe app.py
```

Open your browser and navigate to:
👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## 🤝 Contributing & License

Feel free to open issues or pull requests. Distributed under the MIT License.
