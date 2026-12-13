// web-tree-sitter uses JS string indices. The native CLI and editors using
// UTF-8 buffers need the corresponding byte boundaries, including after LF.
export function createKovaOffsetMap(text: string) {
  const bytes = new Uint32Array(text.length + 1)
  let size = 0
  for (let i = 0; i < text.length; i++) {
    const cp = text.codePointAt(i)!
    if (cp > 0xffff) bytes[++i] = size // interior of a surrogate pair
    size += cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4
    bytes[i + 1] = size
  }
  return {
    toByte(index: number) {
      if (!Number.isInteger(index) || index < 0 || index >= bytes.length ||
          (index > 0 && bytes[index] === bytes[index - 1])) {
        throw new RangeError('Expected a UTF-16 code point boundary')
      }
      return bytes[index]
    },
    toUtf16(byte: number) {
      let lo = 0, hi = bytes.length
      while (lo < hi) {
        const mid = (lo + hi) >>> 1
        if (bytes[mid] < byte) lo = mid + 1
        else hi = mid
      }
      if (bytes[lo] !== byte) throw new RangeError('Expected a UTF-8 code point boundary')
      return lo
    }
  }
}
