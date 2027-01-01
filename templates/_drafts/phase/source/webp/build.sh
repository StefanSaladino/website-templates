#!/bin/sh
# sh build.sh: needs clang and wasm-ld, and the source of libwebp 1.3.2 in src/ (Ubuntu: apt-get source libwebp)
S=src/src
F="$S/dec/alpha_dec.c $S/dec/buffer_dec.c $S/dec/frame_dec.c $S/dec/io_dec.c $S/dec/quant_dec.c $S/dec/tree_dec.c $S/dec/vp8_dec.c $S/dec/vp8l_dec.c $S/dec/webp_dec.c
$S/dsp/alpha_processing.c $S/dsp/cpu.c $S/dsp/dec.c $S/dsp/dec_clip_tables.c $S/dsp/filters.c $S/dsp/lossless.c $S/dsp/rescaler.c $S/dsp/upsampling.c $S/dsp/yuv.c
$S/utils/bit_reader_utils.c $S/utils/color_cache_utils.c $S/utils/filters_utils.c $S/utils/huffman_utils.c $S/utils/quant_levels_dec_utils.c $S/utils/random_utils.c $S/utils/rescaler_utils.c $S/utils/thread_utils.c $S/utils/utils.c"
clang --target=wasm32 -O3 -flto -ffreestanding -fno-builtin-memset -fno-builtin-memcpy -fno-builtin-memmove -mbulk-memory $SIMD -nostdlib -DWEBP_DISABLE_STATS -DWEBP_REDUCE_SIZE -DNDEBUG -Iinc -Isrc -I. -Isrc/src -Wno-everything open.c $F -Wl,--no-entry,--strip-all,--lto-O3,-z,stack-size=131072,--max-memory=67108864 -o ${1:-open.wasm} && ls -l ${1:-open.wasm}
