# StreamDesk Studio

A local React dashboard for preparing MP3 and MP4 files using yt-dlp and FFmpeg.

## Run

Install Node.js 18+, yt-dlp and FFmpeg with ffprobe. From this folder run

    npm install
    npm run build
    npm start

Open http://127.0.0.1:4173. On Windows, you can also double-click **Start StreamDesk.cmd** after installing dependencies.

Set YTDLP_PATH if yt-dlp is not on PATH. Set PORT to change the listening port.

## Use

Paste a public media URL, choose a format and quality, and select Start download. Save the prepared file when it is ready. Activity and default quality are stored in browser local storage.

The server stores prepared files in .downloads. You can remove that folder after stopping the server. Activity links stop working when the server restarts.

Website support depends on yt-dlp. Restricted, private, DRM-protected and login-required media may fail. Only save media you have permission to download. The server is intended for local use.

## Development

Edit src/main.jsx and src/studio.css, then run npm run build. Restart the server after changes to server.js.
