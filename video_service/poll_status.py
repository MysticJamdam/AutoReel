import requests
import time

VIDEO_ID = "3051dd7e-becf-4ec1-88bd-e28b3f693b6b"
URL = f"http://127.0.0.1:5000/generate/status/{VIDEO_ID}"

print(f"Monitoring job {VIDEO_ID}...")
print(f"Polling {URL} every 30s\n")

while True:
    try:
        r = requests.get(URL, timeout=10)
        data = r.json()
        status = data.get("status", "unknown")
        ts = time.strftime("%H:%M:%S")
        print(f"[{ts}] Status: {status}")

        if status == "completed":
            print("\n=== GENERATION COMPLETE ===")
            print(f"Video URL: http://localhost:5000/video/{VIDEO_ID}")
            completed = data.get("completed_at", "")
            print(f"Completed at: {completed}")
            break
        elif status == "failed":
            print("\n=== GENERATION FAILED ===")
            error = data.get("error", "Unknown")
            print(f"Error: {error}")
            break
    except Exception as e:
        print(f"[{time.strftime('%H:%M:%S')}] Poll error: {e}")

    time.sleep(30)
