# Speciely Sampler

A lightweight, static album player template for publishing your own music collection on a website or embedding it in an iframe.

- No account, backend, ads, build step, or JavaScript framework required.
- MIT licensed.
- Minimal, Spotify-inspired album page with a centered cover, expandable description, track list, persistent mini-player, and expanded player.
- Lucide icons for controls and Font Awesome for the wordmark.
- Album and track information is configured with JSON files in `sampler/`.

## Quick start

1. Upload your audio files to `sampler/audio/`.
2. Edit `sampler/main.json` with your album title, artist, year, cover, and optional description.
3. Add each track to `sampler/audio/all.json`.
4. Add optional per-track metadata in `sampler/meta/<id>.json`.
5. Publish the repository with GitHub Pages or host it on any static web host.

## Included demo track

The starter configuration includes **Thoughtness (Demo)** by Kian Moretz, served directly from Wikimedia Commons. The track is dedicated to the public domain under CC0 1.0. It is an external example, not stored in this repository. [Source and license](https://commons.wikimedia.org/wiki/File:Thoughtness.ogg).

Replace the demo entry with your own audio files before publishing your album.

## Track index

`sampler/audio/all.json` accepts this structure:

```json
{
  "tracks": [
    {
      "id": "track-01",
      "audio": "sampler/audio/track-01.mp3"
    }
  ]
}
```

The `id` points to `sampler/meta/<id>.json`. You can also set `meta` to a custom metadata JSON path.

## Track metadata

Example `sampler/meta/track-01.json`:

```json
{
  "title": "Track title",
  "authors": ["Artist name", "Featured artist"],
  "year": 2026,
  "cover": "sampler/cover.svg"
}
```

The `audio` path is relative to the website root. Supported audio formats depend on the visitor's browser; MP3 is a practical default. The optional `duration` field in seconds can be included in the track index to show a duration before playback metadata loads.

## Album metadata

Example `sampler/main.json`:

```json
{
  "title": "Your Album Title",
  "author": "Your Artist Name",
  "year": 2026,
  "cover": "sampler/cover.svg",
  "description": "A short release description."
}
```

## Hosting

This is a static website. It can be served by GitHub Pages or any static file host. For local testing, use a local HTTP server; browsers may block JSON and audio fetches when opening `index.html` directly with a `file://` URL.

## License

MIT — see [LICENSE](LICENSE).
