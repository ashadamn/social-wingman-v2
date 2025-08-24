#!/usr/bin/env python3
"""
Simple icon generator for Social Wingman Chrome Extension
Creates PNG icons in the required sizes using PIL
"""

try:
    from PIL import Image, ImageDraw
    import os
except ImportError:
    print("PIL (Pillow) not found. Installing...")
    import subprocess
    import sys
    subprocess.check_call([sys.executable, "-m", "pip", "install", "Pillow"])
    from PIL import Image, ImageDraw
    import os

def create_icon(size):
    # Create a new image with RGBA mode (supports transparency)
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Create gradient-like background
    for i in range(size):
        for j in range(size):
            # Create a circular gradient effect
            center_x, center_y = size // 2, size // 2
            distance = ((i - center_x) ** 2 + (j - center_y) ** 2) ** 0.5
            max_distance = (size // 2)
            
            if distance <= max_distance:
                # Gradient from purple to blue
                ratio = distance / max_distance
                r = int(99 + (139 - 99) * ratio)   # 99 -> 139
                g = int(102 + (92 - 102) * ratio)  # 102 -> 92  
                b = int(241 + (246 - 241) * ratio) # 241 -> 246
                img.putpixel((i, j), (r, g, b, 255))
    
    # Draw a simple star/sparkle in white
    center_x, center_y = size // 2, size // 2
    star_size = size // 4
    
    # Draw main cross
    draw.line([(center_x - star_size, center_y), (center_x + star_size, center_y)], 
              fill='white', width=max(2, size // 16))
    draw.line([(center_x, center_y - star_size), (center_x, center_y + star_size)], 
              fill='white', width=max(2, size // 16))
    
    # Draw diagonal cross
    diagonal_size = int(star_size * 0.7)
    draw.line([(center_x - diagonal_size, center_y - diagonal_size), 
               (center_x + diagonal_size, center_y + diagonal_size)], 
              fill='white', width=max(1, size // 20))
    draw.line([(center_x - diagonal_size, center_y + diagonal_size), 
               (center_x + diagonal_size, center_y - diagonal_size)], 
              fill='white', width=max(1, size // 20))
    
    # Add small dots for sparkle effect (only for larger icons)
    if size >= 32:
        dot_positions = [
            (center_x - star_size - 4, center_y - star_size - 4),
            (center_x + star_size + 4, center_y - star_size + 2),
            (center_x + star_size - 2, center_y + star_size + 4)
        ]
        for pos in dot_positions:
            if 0 <= pos[0] < size and 0 <= pos[1] < size:
                draw.ellipse([pos[0]-2, pos[1]-2, pos[0]+2, pos[1]+2], fill='white')
    
    return img

def main():
    # Ensure icons directory exists
    os.makedirs('icons', exist_ok=True)
    
    # Create icons in required sizes
    sizes = [16, 32, 48, 128]
    
    for size in sizes:
        print(f"Creating {size}x{size} icon...")
        icon = create_icon(size)
        icon.save(f'icons/icon{size}.png', 'PNG')
        print(f"✓ Created icons/icon{size}.png")
    
    print("\n🎉 All icons created successfully!")
    print("You can now load the extension in Chrome.")

if __name__ == "__main__":
    main()
