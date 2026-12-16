# Track metadata

Add one JSON file per track, named after its unique ID (for example, `track-01.json`).

The player reads metadata from `sampler/meta/<id>.json` by default. Values in `sampler/audio/all.json` override matching metadata fields.

Example:

```json
{
  "title": "Track title",
  "authors": ["Artist name"],
  "year": 2026,
  "cover": "sampler/cover.svg"
}
```
