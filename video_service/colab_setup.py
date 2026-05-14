"""
AutoReel Colab Setup Helper

Utility functions for setting up and running the AutoReel video
generation service on Google Colab with GPU acceleration.
"""

import os
import subprocess
import sys
import time
import requests


def check_gpu():
    """Verify GPU is available and print specs."""
    try:
        result = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,memory.total,memory.free,driver_version",
             "--format=csv,noheader,nounits"],
            capture_output=True, text=True, check=True
        )
        parts = result.stdout.strip().split(", ")
        gpu_name = parts[0]
        total_mem = int(parts[1])
        free_mem = int(parts[2])

        print(f"✅ GPU: {gpu_name}")
        print(f"   Total VRAM: {total_mem} MB")
        print(f"   Free  VRAM: {free_mem} MB")

        if total_mem < 15000:
            print("⚠️  WARNING: Less than 15GB VRAM detected.")
            print("   Wan 2.2 14B needs ~16GB. Consider using a T4 or A100 runtime.")
        else:
            print("   ✅ Sufficient VRAM for Wan 2.2")

        return True
    except Exception as e:
        print(f"❌ No GPU detected: {e}")
        print("   Go to: Runtime → Change runtime type → T4 GPU")
        return False


def setup_model_cache(use_drive=True):
    """Set up HuggingFace model cache, optionally on Google Drive for persistence.

    Args:
        use_drive: If True, mount Google Drive and cache models there.
                   Models persist between sessions (~28GB first download).
    """
    if use_drive:
        try:
            from google.colab import drive
            drive.mount("/content/drive", force_remount=False)

            cache_dir = "/content/drive/MyDrive/autoreel_models"
            os.makedirs(cache_dir, exist_ok=True)

            os.environ["HF_HOME"] = cache_dir
            os.environ["TRANSFORMERS_CACHE"] = os.path.join(cache_dir, "transformers")
            os.environ["DIFFUSERS_CACHE"] = os.path.join(cache_dir, "diffusers")

            print(f"✅ Model cache: {cache_dir} (Google Drive - persistent)")
            print("   First run downloads ~28GB. Subsequent runs load from cache.")
            return cache_dir
        except Exception as e:
            print(f"⚠️  Drive mount failed ({e}), using local cache instead")

    # Fallback: local /content cache (lost on runtime restart)
    cache_dir = "/content/model_cache"
    os.makedirs(cache_dir, exist_ok=True)
    os.environ["HF_HOME"] = cache_dir
    print(f"✅ Model cache: {cache_dir} (local - NOT persistent)")
    return cache_dir


def setup_ngrok(auth_token, port=5000):
    """Configure and start an Ngrok tunnel.

    Args:
        auth_token: Your Ngrok authtoken from https://dashboard.ngrok.com
        port: Port to tunnel (default 5000)

    Returns:
        The public Ngrok URL string
    """
    from pyngrok import ngrok

    # Kill any existing tunnels
    ngrok.kill()

    ngrok.set_auth_token(auth_token)

    public_url = ngrok.connect(port).public_url

    print(f"\n{'='*60}")
    print(f"🚀 PUBLIC URL: {public_url}")
    print(f"{'='*60}")
    print(f"\n📋 Copy this URL and use it in your local setup:\n")
    print(f"   Option 1 (env var):")
    print(f"     set VIDEO_SERVICE_URL={public_url}")
    print(f"\n   Option 2 (application.yml):")
    print(f"     app:")
    print(f"       video-service:")
    print(f"         url: {public_url}")
    print(f"\n{'='*60}\n")

    return public_url


def wait_for_server(url, timeout=300, interval=5):
    """Wait for the Flask server to become healthy.

    Args:
        url: Base URL of the service
        timeout: Max seconds to wait
        interval: Seconds between health checks
    """
    health_url = f"{url}/health"
    start = time.time()

    print(f"⏳ Waiting for server at {health_url} ...")

    while time.time() - start < timeout:
        try:
            resp = requests.get(health_url, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                model_loaded = data.get("model_loaded", False)
                print(f"✅ Server is healthy!")
                print(f"   Model loaded: {'Yes ✅' if model_loaded else 'No (will load on first request)'}")
                print(f"   Jobs in queue: {data.get('jobs_in_queue', 0)}")
                return True
        except Exception:
            pass

        elapsed = int(time.time() - start)
        print(f"   ... waiting ({elapsed}s / {timeout}s)")
        time.sleep(interval)

    print(f"❌ Server did not become healthy within {timeout}s")
    return False


def print_status(public_url):
    """Print the current status of the video service."""
    print(f"\n{'='*60}")
    print(f"AutoReel Video Service Status")
    print(f"{'='*60}")
    print(f"  URL: {public_url}")

    try:
        resp = requests.get(f"{public_url}/health", timeout=10)
        if resp.status_code == 200:
            data = resp.json()
            print(f"  Status: ✅ Running")
            print(f"  Model: {data.get('model', 'unknown')}")
            print(f"  Model Loaded: {'Yes' if data.get('model_loaded') else 'No'}")
            print(f"  Jobs in Queue: {data.get('jobs_in_queue', 0)}")
        else:
            print(f"  Status: ⚠️ Unhealthy (HTTP {resp.status_code})")
    except Exception as e:
        print(f"  Status: ❌ Unreachable ({e})")

    print(f"{'='*60}\n")
