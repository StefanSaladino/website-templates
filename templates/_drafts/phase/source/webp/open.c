// Opens a WebP with Google's own decoder (libwebp 1.3.2, BSD licence, see COPYING) in a fixed piece of memory.
// planes(): the brightness plane as it is stored, and the two colour planes side by side, for a picture of the film or a set.
// colours(): ordinary premultiplied colours, for the light on the counter.
#include "src/webp/decode.h"
#include <stdlib.h>
#include <string.h>
#define OUT(n) __attribute__((export_name(n)))
extern unsigned char __heap_base;
static unsigned char *base = &__heap_base, *top = 0;
static size_t last;
static void *take(size_t n) {
  unsigned char *p = (unsigned char *)(((size_t)top + 15) & ~(size_t)15); top = p + n; last = n;
  size_t have = __builtin_wasm_memory_size(0) * 65536;
  if ((size_t)top > have && __builtin_wasm_memory_grow(0, ((size_t)top - have + 65535) / 65536) == (size_t)-1) return 0;
  return p;
}
void *malloc(size_t n) { return take(n); }
void *calloc(size_t a, size_t b) { void *p = take(a * b); if (p) memset(p, 0, a * b); return p; }
void free(void *p) { (void)p; }
void *realloc(void *p, size_t n) { (void)p; (void)n; return 0; }
void abort(void) { __builtin_trap(); }
int abs(int x) { return x < 0 ? -x : x; }
void qsort(void *b, size_t n, size_t s, int (*c)(const void *, const void *)) { unsigned char *a = b; for (size_t i = 1; i < n; i++) for (size_t j = i; j && c(a + (j - 1) * s, a + j * s) > 0; j--) for (size_t k = 0; k < s; k++) { unsigned char t = a[j * s + k]; a[j * s + k] = a[(j - 1) * s + k]; a[(j - 1) * s + k] = t; } }
#undef memcpy
#undef memset
void *memcpy(void *d, const void *s, size_t n) { unsigned char *a = d; const unsigned char *b = s; while (n--) *a++ = *b++; return d; }
void *memset(void *d, int v, size_t n) { unsigned char *a = d; while (n--) *a++ = v; return d; }
void *memmove(void *d, const void *s, size_t n) { unsigned char *a = d; const unsigned char *b = s; if (a < b) while (n--) *a++ = *b++; else while (n--) a[n] = b[n]; return d; }
int memcmp(const void *x, const void *y, size_t n) { const unsigned char *a = x, *b = y; for (; n--; a++, b++) if (*a != *b) return *a - *b; return 0; }
size_t strlen(const char *s) { size_t n = 0; while (s[n]) n++; return n; }
static int wide, high; static unsigned char *out;
// room for the file; everything from the picture before is given up
OUT("room") unsigned char *room(int n) { top = base; out = 0; return take(n); }
OUT("wide") int get_wide(void) { return wide; }
OUT("high") int get_high(void) { return high; }
OUT("planes") unsigned char *planes(const unsigned char *d, int n, int whole) {
  if (!WebPGetInfo(d, n, &wide, &high)) return 0;
  int w = wide, h = high, cw = (w + 1) / 2, ch = (h + 1) / 2, half = whole ? cw : (cw + 1) / 2;
  out = take((size_t)w * h + half * 2 * ch); unsigned char *c = take((size_t)cw * ch * 2); if (!out || !c) return 0;
  if (!WebPDecodeYUVInto(d, n, out, (size_t)w * h, w, c, (size_t)cw * ch, cw, c + cw * ch, (size_t)cw * ch, cw)) return 0;
  // in a picture of the film only the left half holds colour; a set is colour all over (whole)
  unsigned char *t = out + w * h; for (int y = 0; y < ch; y++) { const unsigned char *u = c + y * cw, *v = u + cw * ch; for (int x = 0; x < half; x++) { *t++ = u[x]; *t++ = v[x]; } }
  return out;
}
OUT("colours") unsigned char *colours(const unsigned char *d, int n) {
  WebPDecoderConfig c; if (!WebPInitDecoderConfig(&c) || WebPGetFeatures(d, n, &c.input) != VP8_STATUS_OK) return 0;
  wide = c.input.width; high = c.input.height; out = take((size_t)wide * high * 4); if (!out) return 0;
  c.output.colorspace = MODE_rgbA; c.output.is_external_memory = 1; c.output.u.RGBA.rgba = out; c.output.u.RGBA.stride = wide * 4; c.output.u.RGBA.size = (size_t)wide * high * 4;
  return WebPDecode(d, n, &c) == VP8_STATUS_OK ? out : 0;
}
