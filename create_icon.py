import zlib
import struct

def create_png(width, height, r, g, b, a=255):
    png = []
    
    png.append(b'\x89PNG\r\n\x1a\n')
    
    def chunk(chunk_type, data):
        length = struct.pack('>I', len(data))
        chunk_data = chunk_type.encode('ascii') + data
        crc = struct.pack('>I', zlib.crc32(chunk_data) & 0xffffffff)
        return length + chunk_data + crc
    
    ihdr = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    png.append(chunk('IHDR', ihdr))
    
    raw_data = []
    for y in range(height):
        raw_data.append(0)
        for x in range(width):
            raw_data.append(r)
            raw_data.append(g)
            raw_data.append(b)
            raw_data.append(a)
    raw_data = bytes(raw_data)
    
    compressed = zlib.compress(raw_data)
    png.append(chunk('IDAT', compressed))
    
    png.append(chunk('IEND', b''))
    
    return b''.join(png)

png_data = create_png(64, 64, 74, 144, 217)
with open('/Users/bingli/Desktop/github/nino-tools/src-tauri/icons/icon.png', 'wb') as f:
    f.write(png_data)
print('Icon created successfully')
