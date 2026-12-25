from http.server import BaseHTTPRequestHandler
import json, os, socket, ipaddress, tempfile, shutil, subprocess, sys
from urllib.parse import urlsplit, quote
import imageio_ffmpeg

# Limit the hosted service to common public media providers.
HOSTS = ("youtube.com", "youtu.be", "instagram.com", "tiktok.com", "vimeo.com",
         "facebook.com", "fb.watch", "reddit.com", "redd.it", "twitch.tv", "soundcloud.com")

def valid_url(url):
    p = urlsplit(url)
    host = (p.hostname or "").lower()
    if p.scheme not in ("https", "http") or p.username or p.password or p.port not in (None, 80, 443):
        return False
    if not any(host == h or host.endswith("." + h) for h in HOSTS):
        return False
    addresses = socket.getaddrinfo(host, None)
    return bool(addresses) and all(ipaddress.ip_address(a[4][0]).is_global for a in addresses)

class handler(BaseHTTPRequestHandler):
    def reply(self, status, message):
        body = json.dumps({"error": message}).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self):
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 8192:
                return self.reply(400, "Invalid request size.")
            data = json.loads(self.rfile.read(size))
            url, fmt, quality = data.get("url", ""), data.get("format"), data.get("quality", "best")
            if fmt not in ("mp3", "mp4") or quality not in ("best", "1080", "720", "480"):
                return self.reply(400, "Invalid format or quality.")
            if not valid_url(url):
                return self.reply(400, "Hosted downloads support public YouTube, Instagram, TikTok, Vimeo, Facebook, Reddit, Twitch and SoundCloud links.")
        except (ValueError, TypeError, OSError):
            return self.reply(400, "Enter a valid public media URL.")
        try:
            with tempfile.TemporaryDirectory() as folder:
                bin_dir = os.path.join(folder, "bin")
                os.mkdir(bin_dir)
                ffmpeg = os.path.join(bin_dir, "ffmpeg")
                shutil.copyfile(imageio_ffmpeg.get_ffmpeg_exe(), ffmpeg)
                os.chmod(ffmpeg, 0o755)
                args = [sys.executable, "-m", "yt_dlp", "--ignore-config", "--no-playlist",
                        "--no-progress", "--no-warnings", "--socket-timeout", "15",
                        "--retries", "2", "--fragment-retries", "2", "--ffmpeg-location", bin_dir,
                        "-o", os.path.join(folder, "media.%(ext)s")]
                if fmt == "mp3":
                    args += ["-x", "--audio-format", "mp3"]
                else:
                    h = "" if quality == "best" else "[height<=" + quality + "]"
                    args += ["-f", "bv" + h + "[ext=mp4]+ba[ext=m4a]/b" + h + "[ext=mp4]/b" + h,
                             "--merge-output-format", "mp4", "--recode-video", "mp4"]
                result = subprocess.run(args + ["--", url], capture_output=True, timeout=240)
                file = os.path.join(folder, "media." + fmt)
                if result.returncode or not os.path.isfile(file):
                    return self.reply(422, "The source could not be downloaded. It may require sign-in, block hosting providers, or be unavailable.")
                self.send_response(200)
                self.send_header("Content-Type", "audio/mpeg" if fmt == "mp3" else "video/mp4")
                self.send_header("Content-Disposition", 'attachment; filename="streamdesk.' + fmt + '"')
                self.send_header("Content-Length", str(os.path.getsize(file)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                with open(file, "rb") as f:
                    shutil.copyfileobj(f, self.wfile, 1024 * 1024)
        except subprocess.TimeoutExpired:
            self.reply(504, "Processing exceeded the hosting time limit. Try a shorter video.")
        except (OSError, RuntimeError):
            self.reply(500, "Media processing failed. Please try again.")
