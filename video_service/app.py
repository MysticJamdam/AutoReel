"""
Video Generation Flask API

REST API for generating Ken Burns style videos from images.
Designed to work with the AutoReel Java backend.
"""

import os
import uuid
import json
from datetime import datetime
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
from video_generator import generate_video

app = Flask(__name__)
CORS(app)

# Configuration
UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), 'uploads')
OUTPUT_FOLDER = os.path.join(os.path.dirname(__file__), 'output')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'webp', 'gif'}

# Ensure folders exist
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
os.makedirs(OUTPUT_FOLDER, exist_ok=True)


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint."""
    return jsonify({
        'status': 'healthy',
        'service': 'video-generator',
        'timestamp': datetime.now().isoformat()
    })


@app.route('/generate', methods=['POST'])
def generate():
    """
    Generate a video from uploaded images.
    
    Expects either:
    1. JSON body with 'image_paths' (list of file paths) and 'style'
    2. Multipart form with image files and 'style' field
    
    Returns:
    - JSON with video_url and video_path
    """
    try:
        # Check if JSON request with image paths
        if request.is_json:
            data = request.get_json()
            image_paths = data.get('image_paths', [])
            style = data.get('style', 'cinematic')
            custom_prompt = data.get('custom_prompt', '')
            
            # Validate image paths exist
            valid_paths = []
            for path in image_paths:
                if os.path.exists(path):
                    valid_paths.append(path)
                else:
                    print(f"Warning: Image path not found: {path}")
            
            if not valid_paths:
                return jsonify({'error': 'No valid image paths provided'}), 400
            
            image_paths = valid_paths
        
        # Check if multipart form with file uploads
        elif 'images' in request.files or request.files:
            files = request.files.getlist('images')
            if not files:
                # Try getting files with indexed keys (images[0], images[1], etc.)
                files = [request.files[key] for key in request.files if key.startswith('image')]
            
            if not files:
                return jsonify({'error': 'No images provided'}), 400
            
            style = request.form.get('style', 'cinematic')
            custom_prompt = request.form.get('custom_prompt', '')
            
            # Save uploaded files
            image_paths = []
            session_id = str(uuid.uuid4())[:8]
            
            for i, file in enumerate(files):
                if file and allowed_file(file.filename):
                    ext = file.filename.rsplit('.', 1)[1].lower()
                    filename = f"{session_id}_{i}.{ext}"
                    filepath = os.path.join(UPLOAD_FOLDER, filename)
                    file.save(filepath)
                    image_paths.append(filepath)
            
            if not image_paths:
                return jsonify({'error': 'No valid images uploaded'}), 400
        
        else:
            return jsonify({'error': 'Request must include images (files or paths)'}), 400
        
        # Validate style
        valid_styles = ['cinematic', 'upbeat', 'minimal', 'retro', 'nature', 'tech']
        if style not in valid_styles:
            style = 'cinematic'
        
        # Generate unique output filename
        video_id = str(uuid.uuid4())
        output_filename = f"{video_id}.mp4"
        output_path = os.path.join(OUTPUT_FOLDER, output_filename)
        
        print(f"Starting video generation...")
        print(f"  Style: {style}")
        print(f"  Images: {len(image_paths)}")
        print(f"  Output: {output_path}")
        
        # Generate the video
        generate_video(image_paths, style, output_path, custom_prompt)
        
        # Return success response
        return jsonify({
            'success': True,
            'video_id': video_id,
            'video_path': output_path,
            'video_url': f'/video/{video_id}',
            'style': style,
            'image_count': len(image_paths)
        })
    
    except Exception as e:
        print(f"Error generating video: {str(e)}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500


@app.route('/video/<video_id>', methods=['GET'])
def get_video(video_id):
    """Serve a generated video file."""
    video_path = os.path.join(OUTPUT_FOLDER, f"{video_id}.mp4")
    
    if not os.path.exists(video_path):
        return jsonify({'error': 'Video not found'}), 404
    
    return send_file(
        video_path,
        mimetype='video/mp4',
        as_attachment=False
    )


@app.route('/video/<video_id>/download', methods=['GET'])
def download_video(video_id):
    """Download a generated video file."""
    video_path = os.path.join(OUTPUT_FOLDER, f"{video_id}.mp4")
    
    if not os.path.exists(video_path):
        return jsonify({'error': 'Video not found'}), 404
    
    return send_file(
        video_path,
        mimetype='video/mp4',
        as_attachment=True,
        download_name=f'reel_{video_id}.mp4'
    )


@app.route('/styles', methods=['GET'])
def get_styles():
    """Get available video styles."""
    from video_generator import STYLE_CONFIGS
    
    styles = []
    for style_id, config in STYLE_CONFIGS.items():
        styles.append({
            'id': style_id,
            'effect': config['effect'],
            'duration_per_image': config['duration_per_image']
        })
    
    return jsonify({'styles': styles})


if __name__ == '__main__':
    print("=" * 50)
    print("AutoReel Video Generation Service")
    print("=" * 50)
    print(f"Upload folder: {UPLOAD_FOLDER}")
    print(f"Output folder: {OUTPUT_FOLDER}")
    print("Starting server on http://localhost:5000")
    print("=" * 50)
    
    app.run(host='0.0.0.0', port=5000, debug=True)
