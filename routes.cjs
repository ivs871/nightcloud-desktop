const base = 'https://soundcloud.com';
const pages = Object.freeze({home: '/discover', feed: '/feed', library: '/you/library', likes: '/you/likes', playlists: '/you/sets', profile: '/you', albums: '/you/albums', chats: '/messages', history: '/you/history', streaming: '/settings/streaming'});
function page(name) { return Object.hasOwn(pages, name) ? base + pages[name] : null; }
function search(value) { return typeof value === 'string' && value.trim() ? base + '/search?q=' + encodeURIComponent(value.trim().slice(0, 300)) : null; }
function trusted(url) { try { const u = new URL(url); return u.protocol === 'https:' && !u.username && !u.password && (u.hostname === 'soundcloud.com' || u.hostname.endsWith('.soundcloud.com')); } catch { return false; } }
module.exports = {page, search, trusted};
