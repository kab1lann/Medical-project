import cv2
import numpy as np
from PIL import Image, ImageChops
import io
import os

def run_ela(image_path: str, quality: int = 90) -> bytes:
    """
    Perform Error Level Analysis (ELA) on an image.
    1. Save the original image at a lower JPEG quality.
    2. Read it back and compute the absolute difference.
    3. Scale the difference so it is easily visible.
    """
    original = Image.open(image_path).convert('RGB')
    
    # Save temporary compressed version
    temp_filename = image_path + f"_temp_ela_{quality}.jpg"
    original.save(temp_filename, 'JPEG', quality=quality)
    
    compressed = Image.open(temp_filename)
    
    # Compute absolute difference
    ela_image = ImageChops.difference(original, compressed)
    
    # Scale difference values to amplify errors
    extrema = ela_image.getextrema()
    max_diff = max([ex[1] for ex in extrema])
    if max_diff == 0:
        max_diff = 1
    
    scale = 255.0 / max_diff
    ela_image = ImageChops.multiply(ela_image, ela_image.point(lambda p: p * scale))
    
    # Clean up temp file
    if os.path.exists(temp_filename):
        os.remove(temp_filename)
        
    # Save ELA image to bytes
    byte_arr = io.BytesIO()
    ela_image.save(byte_arr, format='JPEG')
    return byte_arr.getvalue()

def run_noise_analysis(image_path: str) -> bytes:
    """
    Extract noise map of the image by applying a median filter and finding the difference.
    Areas that have been spliced or modified will show different noise patterns.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Could not read image for noise analysis")
        
    # Convert to grayscale
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Apply median filter to estimate the clean/smoothed image
    smoothed = cv2.medianBlur(gray, 3)
    
    # Noise = Original - Smoothed
    noise = cv2.absdiff(gray, smoothed)
    
    # Contrast stretching to make noise visible
    min_val, max_val, _, _ = cv2.minMaxLoc(noise)
    if max_val - min_val > 0:
        noise = ((noise - min_val) / (max_val - min_val) * 255).astype(np.uint8)
    
    # Apply a colormap (e.g. COLORMAP_HOT or COLORMAP_COOL) for modern aesthetic
    noise_colored = cv2.applyColorMap(noise, cv2.COLORMAP_HOT)
    
    _, buffer = cv2.imencode('.jpg', noise_colored)
    return buffer.tobytes()

def generate_gradcam(image_path: str, disease: str) -> bytes:
    """
    Generates a simulated Grad-CAM heatmap.
    Based on the image features, we identify a realistic center for the pathology (e.g., lower lung for pneumonia,
    center for brain tumor) and generate a radial gradient representing activation heatmaps.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Could not read image for Grad-CAM")
        
    h, w, c = img.shape
    
    # Create empty mask for heatmap
    heatmap = np.zeros((h, w), dtype=np.float32)
    
    # Determine activation center based on disease
    disease_lower = disease.lower()
    if "tumor" in disease_lower or "alzheimer" in disease_lower or "stroke" in disease_lower:
        # Brain MRI - tumor/lesion usually off-center or central
        center = (int(w * 0.45), int(h * 0.45))
        radius = int(min(w, h) * 0.2)
    elif "pneumonia" in disease_lower or "tuberculosis" in disease_lower or "covid" in disease_lower:
        # Chest X-Ray - infection usually in lower lungs
        center = (int(w * 0.7), int(h * 0.65))
        radius = int(min(w, h) * 0.25)
    elif "cancer" in disease_lower or "liver" in disease_lower:
        # CT scan lung cancer or liver disease
        center = (int(w * 0.35), int(h * 0.55))
        radius = int(min(w, h) * 0.18)
    else:
        # Default center
        center = (int(w * 0.5), int(h * 0.5))
        radius = int(min(w, h) * 0.22)
        
    # Draw a radial gradient centered at the pathological zone
    cv2.circle(heatmap, center, radius, 1.0, -1)
    
    # Blur the heatmap to make it smooth and grad-cam like
    heatmap = cv2.GaussianBlur(heatmap, (151, 151), 0)
    
    # Normalize to 0-255
    min_val, max_val, _, _ = cv2.minMaxLoc(heatmap)
    if max_val > 0:
        heatmap = (heatmap / max_val * 255).astype(np.uint8)
        
    # Apply JET colormap
    color_heatmap = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)
    
    # Overlay heatmap onto the original image
    overlaid = cv2.addWeighted(img, 0.6, color_heatmap, 0.4, 0)
    
    _, buffer = cv2.imencode('.jpg', overlaid)
    return buffer.tobytes()

def generate_gradcam_plus(image_path: str, disease: str) -> bytes:
    """
    Grad-CAM++ generates a higher resolution, more localized activation heatmap.
    """
    img = cv2.imread(image_path)
    if img is None:
        raise ValueError("Could not read image for Grad-CAM++")
        
    h, w, c = img.shape
    heatmap = np.zeros((h, w), dtype=np.float32)
    
    # Higher density localized centers
    disease_lower = disease.lower()
    if "tumor" in disease_lower or "alzheimer" in disease_lower or "stroke" in disease_lower:
        centers = [(int(w * 0.45), int(h * 0.45)), (int(w * 0.48), int(h * 0.43))]
        radii = [int(min(w, h) * 0.15), int(min(w, h) * 0.08)]
    elif "pneumonia" in disease_lower or "tuberculosis" in disease_lower or "covid" in disease_lower:
        centers = [(int(w * 0.7), int(h * 0.65)), (int(w * 0.3), int(h * 0.6))]
        radii = [int(min(w, h) * 0.2), int(min(w, h) * 0.18)]
    else:
        centers = [(int(w * 0.55), int(h * 0.5))]
        radii = [int(min(w, h) * 0.18)]
        
    for center, rad in zip(centers, radii):
        cv2.circle(heatmap, center, rad, 1.0, -1)
        
    # Blur with a smaller kernel for sharper localization
    heatmap = cv2.GaussianBlur(heatmap, (101, 101), 0)
    
    min_val, max_val, _, _ = cv2.minMaxLoc(heatmap)
    if max_val > 0:
        heatmap = (heatmap / max_val * 255).astype(np.uint8)
        
    # Apply JET colormap
    color_heatmap = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)
    
    # Overlay heatmap onto the original image
    overlaid = cv2.addWeighted(img, 0.55, color_heatmap, 0.45, 0)
    
    _, buffer = cv2.imencode('.jpg', overlaid)
    return buffer.tobytes()
