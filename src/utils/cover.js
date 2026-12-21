const PICSUM_COVER = /^(https:\/\/picsum\.photos\/seed\/[^/]+)\/\d+\/\d+$/;

export function coverAt(url, width, height) {
  const match = PICSUM_COVER.exec(url);
  return match ? `${match[1]}/${width}/${height}` : url;
}
