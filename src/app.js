const $ = (selector) => document.querySelector(selector);
const audio = $("#audio");
const state = { tracks: [], currentIndex: -1, album: {}, isSeeking: false };

const formatTime = (seconds) => {
	if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
	const minutes = Math.floor(seconds / 60);
	const remainder = Math.floor(seconds % 60).toString().padStart(2, "0");
	return minutes + ":" + remainder;
};

const safeText = (value, fallback = "") => typeof value === "string" ? value : fallback;
const coverFor = (track) => track?.cover || state.album.cover || "sampler/cover.svg";
const artistFor = (track) => Array.isArray(track?.authors) ? track.authors.join(", ") : safeText(track?.author, state.album.author || "Unknown artist");

function renderAlbum() {
	const album = state.album;
	$("#album-title").textContent = safeText(album.title, "Untitled album");
	$("#album-author").textContent = safeText(album.author, "Unknown artist");
	$("#album-year").textContent = safeText(String(album.year || ""), "");
	$("#album-description").textContent = safeText(album.description);
	$("#description-wrap").hidden = !safeText(album.description);
	$("#album-cover").src = safeText(album.cover, "sampler/cover.svg");
	$("#album-cover").alt = safeText(album.title, "Album") + " cover";
	$("#track-count").textContent = state.tracks.length + (state.tracks.length === 1 ? " track" : " tracks");
	$("#footer-album").textContent = safeText(album.title);
	document.title = safeText(album.title, "Speciely Sampler") + " — Speciely Sampler";
}

function renderTracks() {
	const list = $("#track-list");
	list.replaceChildren();
	if (!state.tracks.length) {
		const empty = document.createElement("div");
		empty.className = "empty-state";
		empty.textContent = "No tracks yet. Add audio files and register them in sampler/audio/all.json.";
		list.append(empty);
		return;
	}
	state.tracks.forEach((track, index) => {
		const row = document.createElement("div");
		row.className = "track-row" + (index === state.currentIndex ? " active" : "");
		row.tabIndex = 0;
		row.setAttribute("role", "button");
		row.setAttribute("aria-label", "Play " + safeText(track.title, "track"));
		const number = document.createElement("span");
		number.className = "track-number";
		number.textContent = String(index + 1);
		const playIcon = document.createElement("span");
		playIcon.className = "row-play";
		playIcon.innerHTML = '<i data-lucide="play" aria-hidden="true"></i>';
		number.append(playIcon);
		const main = document.createElement("div");
		main.className = "track-main";
		const image = document.createElement("img");
		image.className = "track-thumb";
		image.src = coverFor(track);
		image.alt = "";
		const copy = document.createElement("div");
		copy.className = "track-copy";
		const title = document.createElement("div");
		title.className = "track-title";
		title.textContent = safeText(track.title, "Untitled track");
		const artist = document.createElement("div");
		artist.className = "track-artist";
		artist.textContent = artistFor(track);
		copy.append(title, artist);
		main.append(image, copy);
		const release = document.createElement("span");
		release.className = "track-release";
		release.textContent = safeText(String(track.year || state.album.year || ""));
		const duration = document.createElement("span");
		duration.className = "track-duration";
		duration.textContent = formatTime(Number(track.duration) || 0);
		row.append(number, main, release, duration);
		row.addEventListener("click", () => playTrack(index));
		row.addEventListener("keydown", (event) => {
			if (event.key === "Enter" || event.key === " ") {
				event.preventDefault();
				playTrack(index);
			}
		});
		list.append(row);
	});
}

function updatePlayer() {
	const track = state.tracks[state.currentIndex];
	const title = track ? safeText(track.title, "Untitled track") : "Nothing playing";
	const artist = track ? artistFor(track) : "Choose a track";
	$("#player-title").textContent = title;
	$("#player-author").textContent = artist;
	$("#full-title").textContent = title;
	$("#full-author").textContent = artist;
	$("#player-cover").src = coverFor(track);
	$("#full-cover").src = coverFor(track);
	const playing = !audio.paused && Boolean(audio.src);
	["#toggle-play", "#full-toggle"].forEach((selector) => {
		const button = $(selector);
		button.innerHTML = playing ? '<i data-lucide="pause" aria-hidden="true"></i>' : '<i data-lucide="play" aria-hidden="true"></i>';
		button.setAttribute("aria-label", playing ? "Pause" : "Play");
	});
	$("#track-count").textContent = state.tracks.length + (state.tracks.length === 1 ? " track" : " tracks");
	renderTracks();
	if (window.lucide) window.lucide.createIcons();
}

function playTrack(index) {
	if (index < 0 || index >= state.tracks.length) return;
	state.currentIndex = index;
	const track = state.tracks[index];
	audio.src = track.audio;
	audio.play().then(updatePlayer).catch(() => {
		updatePlayer();
		console.warn("Could not play audio file:", track.audio);
	});
	updatePlayer();
}

function togglePlayback() {
	if (state.currentIndex < 0) {
		if (state.tracks.length) playTrack(0);
		return;
	}
	if (audio.paused) audio.play().catch(() => {});
	else audio.pause();
	updatePlayer();
}

function skipTrack(direction) {
	if (!state.tracks.length) return;
	const next = (state.currentIndex + direction + state.tracks.length) % state.tracks.length;
	playTrack(next);
}

function updateProgress() {
	if (!Number.isFinite(audio.duration) || !audio.duration) return;
	const value = Math.round((audio.currentTime / audio.duration) * 1000);
	if (!state.isSeeking) {
		$("#seek-bar").value = String(value);
		$("#full-seek-bar").value = String(value);
	}
	$("#current-time").textContent = formatTime(audio.currentTime);
	$("#full-current-time").textContent = formatTime(audio.currentTime);
	$("#total-time").textContent = formatTime(audio.duration);
	$("#full-total-time").textContent = formatTime(audio.duration);
}

function seek(value) {
	if (!Number.isFinite(audio.duration) || !audio.duration) return;
	audio.currentTime = (Number(value) / 1000) * audio.duration;
	updateProgress();
}

function setFullscreen(open) {
	$("#full-player").classList.toggle("open", open);
	$("#full-player").setAttribute("aria-hidden", String(!open));
	document.body.style.overflow = open ? "hidden" : "";
}

async function init() {
	try {
		const [albumResponse, tracksResponse] = await Promise.all([
			fetch("sampler/main.json"),
			fetch("sampler/audio/all.json")
		]);
		if (!albumResponse.ok || !tracksResponse.ok) throw new Error("Sampler configuration could not be loaded.");
		state.album = await albumResponse.json();
		const trackIndex = await tracksResponse.json();
		const entries = Array.isArray(trackIndex) ? trackIndex : trackIndex.tracks;
		if (!Array.isArray(entries)) throw new Error("sampler/audio/all.json must contain an array or a tracks array.");
		state.tracks = await Promise.all(entries.map(async (entry) => {
			const metadataPath = entry.meta || ("sampler/meta/" + encodeURIComponent(entry.id) + ".json");
			let metadata = {};
			try {
				const response = await fetch(metadataPath);
				if (response.ok) metadata = await response.json();
			} catch (error) {
				console.warn("Could not load track metadata:", metadataPath, error);
			}
			return { ...metadata, ...entry, audio: entry.audio || entry.path };
		}));
		state.tracks = state.tracks.filter((track) => typeof track.audio === "string" && track.audio.length);
		renderAlbum();
		renderTracks();
		updatePlayer();
		if (window.lucide) window.lucide.createIcons();
	} catch (error) {
		console.error(error);
		$("#album-title").textContent = "Sampler could not be loaded";
		$("#track-list").innerHTML = '<div class="empty-state">Check that sampler/main.json and sampler/audio/all.json are valid JSON files and that the site is served over HTTP(S).</div>';
	}
}

$("#play-album").addEventListener("click", () => state.tracks.length && playTrack(state.currentIndex < 0 ? 0 : state.currentIndex));
$("#shuffle-album").addEventListener("click", () => {
	if (!state.tracks.length) return;
	const index = Math.floor(Math.random() * state.tracks.length);
	playTrack(index);
});
$("#toggle-play").addEventListener("click", togglePlayback);
$("#full-toggle").addEventListener("click", togglePlayback);
$("#previous-track").addEventListener("click", () => skipTrack(-1));
$("#full-previous").addEventListener("click", () => skipTrack(-1));
$("#next-track").addEventListener("click", () => skipTrack(1));
$("#full-next").addEventListener("click", () => skipTrack(1));
$("#open-fullscreen").addEventListener("click", () => setFullscreen(true));
$("#close-fullscreen").addEventListener("click", () => setFullscreen(false));
$("#full-player").addEventListener("click", (event) => {
	if (event.target === $("#full-player")) setFullscreen(false);
});
["#seek-bar", "#full-seek-bar"].forEach((selector) => {
	$(selector).addEventListener("input", (event) => {
		state.isSeeking = true;
		seek(event.target.value);
	});
	$(selector).addEventListener("change", () => { state.isSeeking = false; });
});
audio.addEventListener("timeupdate", updateProgress);
audio.addEventListener("loadedmetadata", updateProgress);
audio.addEventListener("play", updatePlayer);
audio.addEventListener("pause", updatePlayer);
audio.addEventListener("ended", () => skipTrack(1));
document.addEventListener("keydown", (event) => {
	if (event.key === "Escape") setFullscreen(false);
});
init();