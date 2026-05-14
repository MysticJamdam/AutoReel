#!/bin/bash

# AutoReel Video Service Startup Script (Wan 2.1 I2V)
# Runs the Flask Gunicorn wrapper and ensures dependencies are satisfied.

echo ">>> AutoReel Wan 2.1 Video Generation Service <<<"
echo "Initializing..."

# 1. Activate Virtual Environment automatically if exists
if [ -d "venv" ]; then
    source venv/bin/activate
elif [ -d "wan_env" ]; then
    source wan_env/bin/activate
else
    echo "Warning: No venv or wan_env found. Running in global Python environment."
fi

# 2. Ensure critical missing dependencies map to the correct versions
# 'accelerate' is strictly required for enable_model_cpu_offload()
# 'torchvision' is required to clear the CLIPImageProcessor error
echo "Ensuring required packages are installed..."
pip install -U accelerate torchvision diffusers transformers || exit 1

echo "--------------------------------------------------------"
echo "Starting Server Process..."
echo "Press Ctrl+C to fully stop."
echo "--------------------------------------------------------"

# 3. Environment Variable Setup
export PORT=5000
export TMPDIR=/tmp

# 4. Gunicorn loop - uses a single worker to preserve VRAM but prevents crashes
while true; do
    gunicorn -w 1 -k gthread --threads 4 -b 0.0.0.0:5000 app:app \
        --timeout 900 \
        --access-logfile access.log \
        --error-logfile error.log
    
    echo "Gunicorn crashed or stopped. Restarting in 2 seconds..."
    sleep 2
done
