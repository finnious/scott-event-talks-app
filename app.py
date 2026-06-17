import os
import re
import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

# Simple in-memory cache to prevent overloading the feed server
FEED_CACHE = {
    'data': None,
    'last_updated': 0
}
CACHE_DURATION_SECS = 300  # 5 minutes
FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

def clean_html_for_text(html_content):
    """Strip HTML tags to get plain text, useful for tweet drafting."""
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', html_content)
    # Decode some common HTML entities
    text = text.replace('&nbsp;', ' ')
    text = text.replace('&amp;', '&')
    text = text.replace('&lt;', '<')
    text = text.replace('&gt;', '>')
    text = text.replace('&quot;', '"')
    text = text.replace('&#39;', "'")
    # Replace multiple spaces/newlines with single ones
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

def fetch_and_parse_release_notes(force=False):
    """Fetches the release notes Atom feed and parses it into structured updates."""
    global FEED_CACHE
    now = time.time()
    
    if not force and FEED_CACHE['data'] is not None and (now - FEED_CACHE['last_updated'] < CACHE_DURATION_SECS):
        print("Returning release notes from cache...")
        return FEED_CACHE['data']

    print(f"Fetching fresh release notes from {FEED_URL}...")
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    }
    
    try:
        response = requests.get(FEED_URL, headers=headers, timeout=15)
        response.raise_for_status()
        xml_content = response.content
    except Exception as e:
        print(f"Error fetching the feed: {e}")
        # If fetch fails but we have cached data, return cached data as a fallback
        if FEED_CACHE['data'] is not None:
            print("Fetch failed. Returning stale cache as fallback.")
            return FEED_CACHE['data']
        raise e

    try:
        root = ET.fromstring(xml_content)
    except Exception as e:
        print(f"Error parsing XML: {e}")
        raise ValueError(f"Invalid XML content: {e}")

    ns = {'atom': 'http://www.w3.org/2005/Atom'}
    parsed_items = []
    
    # Iterate through all <entry> tags
    for entry in root.findall('atom:entry', ns):
        title = entry.find('atom:title', ns)
        date_str = title.text if title is not None else "Unknown Date"
        
        updated_el = entry.find('atom:updated', ns)
        updated_time = updated_el.text if updated_el is not None else ""
        
        link_el = entry.find('atom:link', ns)
        # BigQuery feed link element uses href attribute
        base_link = link_el.attrib.get('href') if link_el is not None else "https://cloud.google.com/bigquery/docs/release-notes"
        
        content_el = entry.find('atom:content', ns)
        content_html = content_el.text if content_el is not None else ""
        
        # Segment content by <h3> headers (e.g. <h3>Feature</h3>, <h3>Announcement</h3>)
        # We can extract each <h3> section as a separate release item
        matches = list(re.finditer(r'<h3>(.*?)</h3>', content_html))
        
        if not matches:
            # If no <h3> categories found, treat the entire entry as one general update
            plain_text = clean_html_for_text(content_html)
            parsed_items.append({
                'id': f"{date_str.replace(' ', '_')}-general",
                'date': date_str,
                'updated_time': updated_time,
                'category': 'General',
                'html_content': content_html,
                'plain_text': plain_text,
                'link': base_link
            })
            continue

        for i, match in enumerate(matches):
            category = match.group(1).strip()
            start_idx = match.end()
            end_idx = matches[i+1].start() if i+1 < len(matches) else len(content_html)
            
            section_html = content_html[start_idx:end_idx].strip()
            plain_text = clean_html_for_text(section_html)
            
            # Formulate specific category anchor if possible, otherwise use standard anchor
            # e.g., https://docs.cloud.google.com/bigquery/docs/release-notes#June_16_2026
            # The XML feed's base_link usually has a date anchor. We'll use that as the source link.
            link = base_link
            
            # Generate a unique item ID
            clean_category = re.sub(r'[^a-zA-Z0-9]', '', category).lower()
            item_id = f"{date_str.replace(' ', '_')}-{clean_category}-{i}"
            
            parsed_items.append({
                'id': item_id,
                'date': date_str,
                'updated_time': updated_time,
                'category': category,
                'html_content': section_html,
                'plain_text': plain_text,
                'link': link
            })
            
    # Cache the results
    FEED_CACHE['data'] = parsed_items
    FEED_CACHE['last_updated'] = now
    return parsed_items

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/release-notes')
def get_release_notes():
    force_refresh = request.args.get('force', 'false').lower() == 'true'
    try:
        notes = fetch_and_parse_release_notes(force=force_refresh)
        return jsonify({
            'success': True,
            'count': len(notes),
            'last_cached_time': time.strftime('%Y-%m-%d %H:%M:%S', time.localtime(FEED_CACHE['last_updated'])),
            'data': notes
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

if __name__ == '__main__':
    # Bind to all interfaces, port 5000 is standard
    app.run(debug=True, host='127.0.0.1', port=5000)
