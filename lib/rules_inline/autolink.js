// Process autolinks '<protocol:...>'

import url_schemas from '../common/url_schemas';
import normalizeLink from '../helpers/normalize_link';


/*eslint max-len:0*/
var EMAIL_RE    = /^<([a-zA-Z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)>/;
var AUTOLINK_RE = /^<([a-zA-Z.\-]{1,25}):([^<>\x00-\x20]*)>/;


export default function autolink(state, silent) {
  var tail, linkMatch, emailMatch, url, fullUrl, ch, end,
      pos = state.pos,
      max = state.src.length;

  if (state.src.charCodeAt(pos) !== 0x3C/* < */) { return false; }

  // Scan forward for the closing '>' without slicing the whole remaining
  // source. Neither AUTOLINK_RE nor EMAIL_RE can match across '<', '>' or
  // control/space characters, so stop at the first one of those. This keeps
  // the total work linear for inputs with many unterminated '<'.
  end = pos + 1;
  for (;;) {
    if (end >= max) { return false; }
    ch = state.src.charCodeAt(end);
    if (ch === 0x3E/* > */) { break; }
    if (ch === 0x3C/* < */ || ch <= 0x20) { return false; }
    end++;
  }

  tail = state.src.slice(pos, end + 1);

  linkMatch = tail.match(AUTOLINK_RE);

  if (linkMatch) {
    if (url_schemas.indexOf(linkMatch[1].toLowerCase()) < 0) { return false; }

    url = linkMatch[0].slice(1, -1);
    fullUrl = normalizeLink(url);
    if (!state.parser.validateLink(url)) { return false; }

    if (!silent) {
      state.push({
        type: 'link_open',
        href: fullUrl,
        level: state.level
      });
      state.push({
        type: 'text',
        content: url,
        level: state.level + 1
      });
      state.push({ type: 'link_close', level: state.level });
    }

    state.pos += linkMatch[0].length;
    return true;
  }

  emailMatch = tail.match(EMAIL_RE);

  if (emailMatch) {

    url = emailMatch[0].slice(1, -1);

    fullUrl = normalizeLink('mailto:' + url);
    if (!state.parser.validateLink(fullUrl)) { return false; }

    if (!silent) {
      state.push({
        type: 'link_open',
        href: fullUrl,
        level: state.level
      });
      state.push({
        type: 'text',
        content: url,
        level: state.level + 1
      });
      state.push({ type: 'link_close', level: state.level });
    }

    state.pos += emailMatch[0].length;
    return true;
  }

  return false;
};
