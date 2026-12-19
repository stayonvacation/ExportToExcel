import JSZip from 'jszip';
import { ChatError } from './whatsappParser.js';

const isJunk = (name) => /(^|\/)(__MACOSX\/|\._|\.DS_Store)/.test(name);

/** Validate + open a ZIP and list candidate chat .txt files (media is ignored). */
export async function openZip(file) {
  const name = file?.name || '';
  if (!/\.zip$/i.test(name)) {
    throw new ChatError('NOT_ZIP', 'Please upload a .zip file exported from WhatsApp (Export chat → Without media or With media).');
  }
  let zip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    throw new ChatError('INVALID_ZIP', 'This ZIP file could not be opened. It may be corrupted — please export the chat again and retry.');
  }
  const txtFiles = [];
  zip.forEach((path, entry) => {
    if (entry.dir || isJunk(path)) return;
    if (/\.txt$/i.test(path)) {
      txtFiles.push({
        path,
        name: path.split('/').pop(),
        size: entry._data?.uncompressedSize ?? 0,
      });
    }
  });
  if (!txtFiles.length) {
    throw new ChatError('NO_TXT', 'No chat text (.txt) file was found inside this ZIP. Make sure it is a WhatsApp chat export.');
  }
  // Prefer the most likely chat file first.
  txtFiles.sort((a, b) => {
    const score = (f) => (/^_?chat\.txt$/i.test(f.name) || /whatsapp chat/i.test(f.name) ? 0 : 1);
    return score(a) - score(b) || b.size - a.size;
  });
  return { zip, txtFiles };
}

export async function readTxtFromZip(zip, path) {
  const entry = zip.file(path);
  if (!entry) throw new ChatError('NO_TXT', 'The selected file could not be found in the ZIP.');
  return entry.async('string');
}
