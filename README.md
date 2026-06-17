# BigQuery Release Stream Web App

A gorgeous, real-time client dashboard built with Python Flask and vanilla CSS/JavaScript that fetches the official Google BigQuery release notes XML feed, parses and segments compound updates, and allows users to share individual features instantly on X (Twitter).

---

## ✨ Features

* **📡 Live XML Feed Parsing**: Fetches the official Google Cloud BigQuery Atom release feed directly from source.
* **🔪 Content Segmentation**: Breaks down large compound daily updates into beautiful, standalone cards so you can read and share individual features, announcements, or issues.
* **⚡ Ultra-fast Read-Through Cache**: Implements an in-memory 5-minute cache with a manual forced-refresh bypass parameter to protect source endpoints and load pages instantly.
* **🔍 Real-Time Full-Text Search**: Filter and find specific updates instantly as you type.
* **🏷️ Dynamic Category Pills**: Click to filter updates by *Features*, *Announcements*, *Issues*, or *Deprecations*, complete with real-time reactive badge counters.
* **🐦 Interactive X (Twitter) Card Composer**:
  * **3 Smart Draft Templates**: *Professional*, *Hype / Dev*, or *Punchy* templates.
  * **Interactive Counter Ring**: A glowing circular SVG graphic that tracks your character limit (out of 280) and changes color dynamically.
  * **Mock Post Preview**: A pixel-perfect recreation of how your post will render on X (Twitter) before you publish it.
* **📋 Clipboard Link Sharing**: Easily copy the direct release note anchor URL to your clipboard, supported by interactive toast alerts.
* **🌌 Immersive Responsive Design**: Sleek dark mode using background glowing orbs, elegant CSS glassmorphism, native typography, and fluid micro-animations.

---

## 📂 Project Directory Structure

```
├── app.py                  # Flask server (Feed fetching, caching, segmentation logic)
├── requirements.txt        # Backend dependencies (Flask, requests)
├── .gitignore              # Standard ignore configurations (cache, venv, IDE files)
├── templates/
│   └── index.html          # Immersive dashboard & composer modal markup
└── static/
    ├── css/
    │   └── style.css       # Custom dark-theme glassmorphism styling & animations
    └── js/
        └── app.js          # DOM controller, search-and-filter logic, Twitter card preview
```

---

## 🚀 Setup & Installation

### Prerequisites
Make sure you have **Python 3.10+** installed on your system.

### 1. Clone or Download the Workspace
Move into your project workspace:
```bash
cd agy-cli-projects
```

### 2. Set Up a Python Virtual Environment
Initialize a virtual environment to manage dependencies:
```bash
# Windows
python -m venv .venv
.venv\Scripts\activate

# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
```

### 3. Install Requirements
Install dependencies using pip:
```bash
pip install -r requirements.txt
```

### 4. Run the Development Server
Launch the Flask server:
```bash
python app.py
```
Open your browser and navigate to **[http://127.0.0.1:5000](http://127.0.0.1:5000)**!

---

## 🛠️ Deep Dive Walkthrough
For a comprehensive architectural explanation, request-response sequence diagrams, and detailed logic traces, refer to the technical deep-dive documentation inside your workspace:
👉 **[project_deep_dive.md](project_deep_dive.md)**

---

## 📄 License
This project is licensed under the MIT License. Feel free to modify and customize it for your personal stream or integrations!
