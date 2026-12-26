# ============================================================================
# WASM Build System — wasm32-unknown-unknown + wasm-bindgen
# ============================================================================
# Prerequisites:
#   rustup target add wasm32-unknown-unknown
#   cargo install wasm-bindgen-cli  (or: make setup)
#
# Usage:
#   make setup       — install Rust target + wasm-bindgen-cli
#   make build       — run pnpm build
#   make wasm        — software-renderer build  → src/core/ (default + SIMD modules)
#   make wasm-webgl  — WebGL2 build             → src/webgl/
#   make wasm-webgpu — WebGPU build             → src/webgpu/
#   make wasm-all    — all variants
#   make clean       — remove build artefacts
#
# Feature flag overrides (pass on command line or edit defaults below):
#   make wasm WASM_FEATURES_SW="tvg,tvg-cpu,dotlottie,wasm-bindgen-api"
# ============================================================================

DOTLOTTIE_RS_DIR  ?= dotlottie-rs
DOTLOTTIE_RS_CRATE := $(DOTLOTTIE_RS_DIR)/dotlottie-rs
WASM_OUT_BASE     := $(DOTLOTTIE_RS_DIR)/release

WEB_SRC_CORE   := src/core
WEB_SRC_WEBGL  := src/webgl
WEB_SRC_WEBGPU := src/webgpu

WASM_TARGET := wasm32-unknown-unknown
WASM_MAX_MEMORY ?= 2147483648
WASM_MANIFEST := $(DOTLOTTIE_RS_CRATE)/Cargo.toml
WASM_ARTIFACT := $(DOTLOTTIE_RS_CRATE)/target/$(WASM_TARGET)/release/dotlottie_rs.wasm
WASM_LOCKFILE := $(DOTLOTTIE_RS_CRATE)/Cargo.lock
# What panics say has the paths of the source in it: not with the name of who builds it.
WASM_RUSTFLAGS := -C target-feature=+bulk-memory --remap-path-prefix=$(HOME)=home
WASM_OPT_FLAGS := --enable-bulk-memory --enable-nontrapping-float-to-int --enable-sign-ext --enable-mutable-globals

# Release profile for the engine build. No strip: wasm-bindgen reads the
# target_features section, and wasm-opt drops the names afterwards.
WASM_CARGO_PROFILE ?= CARGO_PROFILE_RELEASE_OPT_LEVEL=3 CARGO_PROFILE_RELEASE_LTO=fat CARGO_PROFILE_RELEASE_CODEGEN_UNITS=1 CARGO_PROFILE_RELEASE_PANIC=abort

WASM_FEATURES_COMMON ?= tvg,tvg-cpu,tvg-png,tvg-jpg,tvg-webp,tvg-ttf,tvg-otf,tvg-lottie-expressions,dotlottie,theming,state-machines,audio,audio-wav,audio-flac,audio-ogg,audio-m4a,script,wasm-bindgen-api
# The default build draws on the CPU, and with WebGPU the files that have shaders.
WASM_FEATURES_SW     ?= $(WASM_FEATURES_COMMON),tvg-wg,webgpu,script-gpu
WASM_FEATURES_WEBGL  ?= $(WASM_FEATURES_COMMON),tvg-gl,webgl
WASM_FEATURES_WEBGPU ?= $(WASM_FEATURES_COMMON),tvg-wg,webgpu,script-gpu

# sed -i behaves differently on macOS (BSD) vs Linux (GNU)
ifeq ($(shell uname),Darwin)
  SED_I := sed -i ''
else
  SED_I := sed -i
endif

# Apple's system clang lacks the WebAssembly backend.  Use Homebrew LLVM if
# present, otherwise fall back to whatever clang/clang++ is on PATH.
LLVM_PREFIX := $(shell brew --prefix llvm 2>/dev/null)
ifneq ($(LLVM_PREFIX),)
  WASM_CC  := $(LLVM_PREFIX)/bin/clang
  WASM_CXX := $(LLVM_PREFIX)/bin/clang++
else
  WASM_CC  := clang
  WASM_CXX := clang++
endif

BOLD   := \033[1m
CYAN   := \033[36m
GREEN  := \033[32m
YELLOW := \033[33m
RESET  := \033[0m

comma := ,

# All Gpu* types of web-sys need it.
WASM_GPU_RUSTFLAGS := --cfg=web_sys_unstable_apis
WASM_GPU_FEATURES := tvg-wg$(comma)webgpu$(comma)script-gpu

.PHONY: help setup wasm wasm-webgl wasm-webgpu wasm-all build clean

help:
	@printf "$(BOLD)$(CYAN)dotlottie-web Custom Build System$(RESET)\n"
	@printf "$(CYAN)══════════════════════════════════$(RESET)\n\n"
	@printf "$(BOLD)WASM Targets$(RESET)\n"
	@printf "  make wasm          — software-renderer build, default and SIMD modules\n"
	@printf "  make wasm-webgl    — WebGL2 build\n"
	@printf "  make wasm-webgpu   — WebGPU build\n"
	@printf "  make wasm-all      — all variants\n\n"
	@printf "$(BOLD)Build$(RESET)\n"
	@printf "  make build         — run pnpm build\n\n"
	@printf "$(BOLD)Setup$(RESET)\n"
	@printf "  make setup         — install Rust target + wasm-bindgen-cli\n\n"
	@printf "$(BOLD)Clean$(RESET)\n"
	@printf "  make clean         — remove build artefacts\n\n"

# Print build header showing variant, features, and destination
define print_build_info
	@printf "$(BOLD)$(CYAN)┌─────────────────────────────────────────┐$(RESET)\n"
	@printf "$(BOLD)$(CYAN)│  dotlottie-web · WASM Custom Build      │$(RESET)\n"
	@printf "$(BOLD)$(CYAN)└─────────────────────────────────────────┘$(RESET)\n"
	@printf "  $(BOLD)Variant :$(RESET) $(YELLOW)$(1)$(RESET)\n"
	@printf "  $(BOLD)Features:$(RESET) $(GREEN)$(2)$(RESET)\n"
	@printf "  $(BOLD)Output  :$(RESET) $(3)\n\n"
endef

# Install the wasm32-unknown-unknown Rust target and wasm-bindgen-cli (version-matched)
setup:
	@rustup target add $(WASM_TARGET)
	@if [ ! -f $(WASM_LOCKFILE) ]; then cargo generate-lockfile --manifest-path $(WASM_MANIFEST); fi
	@cargo install wasm-bindgen-cli \
		--version "$$(grep -A1 'name = "wasm-bindgen"' $(WASM_LOCKFILE) | grep version | head -1 | sed 's/.*"\(.*\)"/\1/')" \
		--locked

# Build a WASM variant using cargo rustc + wasm-bindgen + wasm-opt
# $(1) = extra features (e.g. tvg-gl,webgl)
# $(2) = extra RUSTFLAGS (e.g. --cfg=web_sys_unstable_apis)
# $(3) = output directory (e.g. $(WASM_OUT_BASE)/wasm)
# $(4) = web src directory (e.g. $(WEB_SRC_CORE))
# $(5) = extra wasm-opt flags (e.g. --enable-simd)
define wasm_build
	@mkdir -p $(3)
	CC=$(WASM_CC) CXX=$(WASM_CXX) RUSTFLAGS="$(WASM_RUSTFLAGS) $(2) -C link-arg=--max-memory=$(WASM_MAX_MEMORY)" \
		$(WASM_CARGO_PROFILE) \
		cargo rustc \
			--manifest-path $(WASM_MANIFEST) \
			--crate-type cdylib \
			--target $(WASM_TARGET) \
			--release \
			--no-default-features \
			--features $(WASM_FEATURES_COMMON)$(if $(1),$(comma)$(1))
	wasm-bindgen $(WASM_ARTIFACT) \
		--out-dir $(3) \
		--target web \
		--typescript
	@if command -v wasm-opt >/dev/null 2>&1; then \
		wasm-opt $(3)/dotlottie_rs_bg.wasm -o $(3)/dotlottie_rs_bg.wasm -O3 $(WASM_OPT_FLAGS) $(5); \
	fi
	@# Replace import.meta.url fallback — bundlers (webpack/Next.js) try to resolve
	@# the .wasm path at build time.  DotLottieWasmLoader always provides a URL.
	$(SED_I) \
		"s|module_or_path = new URL('dotlottie_rs_bg.wasm', import.meta.url);|throw new Error('WASM module URL must be provided via DotLottieWasmLoader or setWasmUrl().');|" \
		$(3)/dotlottie_rs.js
	mkdir -p $(4)
	cp $(3)/dotlottie_rs_bg.wasm      $(4)/dotlottie-player.wasm
	cp $(3)/dotlottie_rs.js           $(4)/dotlottie-player.js
	cp $(3)/dotlottie_rs.d.ts         $(4)/dotlottie-player.d.ts
	cp $(3)/dotlottie_rs_bg.wasm.d.ts $(4)/dotlottie-player.wasm.d.ts
endef

# Default build: draws on the CPU, and with WebGPU the files that have shaders. Two modules come out of it:
# dotlottie-player.wasm, and dotlottie-player.simd.wasm with ThorVG's SIMD kernels,
# which the loader picks where the browser supports WASM SIMD. Only the .wasm of the
# SIMD build is kept: it is loaded through the glue of the default build, and the cmp
# fails the build if the two glue files ever differ.
WASM_SIMD_STAGE := $(WASM_OUT_BASE)/wasm-simd/web

wasm:
	$(call print_build_info,Software (core),$(WASM_FEATURES_SW),$(WEB_SRC_CORE))
	$(call wasm_build,$(WASM_GPU_FEATURES),$(WASM_GPU_RUSTFLAGS),$(WASM_OUT_BASE)/wasm,$(WEB_SRC_CORE))
	$(call print_build_info,Software SIMD (core),$(WASM_FEATURES_SW)$(comma)tvg-simd,$(WEB_SRC_CORE))
	$(call wasm_build,$(WASM_GPU_FEATURES)$(comma)tvg-simd,$(WASM_GPU_RUSTFLAGS),$(WASM_OUT_BASE)/wasm-simd,$(WASM_SIMD_STAGE),--enable-simd)
	@cmp $(WASM_SIMD_STAGE)/dotlottie-player.js $(WEB_SRC_CORE)/dotlottie-player.js || \
		{ printf "The SIMD build's JS glue differs from $(WEB_SRC_CORE)/dotlottie-player.js\n"; exit 1; }
	cp $(WASM_SIMD_STAGE)/dotlottie-player.wasm $(WEB_SRC_CORE)/dotlottie-player.simd.wasm
	cp $(DOTLOTTIE_RS_CRATE)/src/script/runtime/threads.js $(WEB_SRC_CORE)/dotlottie.script-threads.js
	@printf "$(BOLD)$(GREEN)✓ Done$(RESET) → $(WEB_SRC_CORE)\n\n"

# WebGL2 build
wasm-webgl:
	$(call print_build_info,WebGL2,$(WASM_FEATURES_WEBGL),$(WEB_SRC_WEBGL))
	$(call wasm_build,tvg-gl$(comma)webgl,,$(WASM_OUT_BASE)/wasm-webgl,$(WEB_SRC_WEBGL))
	@printf "$(BOLD)$(GREEN)✓ Done$(RESET) → $(WEB_SRC_WEBGL)\n\n"

# WebGPU build
wasm-webgpu:
	$(call print_build_info,WebGPU,$(WASM_FEATURES_WEBGPU),$(WEB_SRC_WEBGPU))
	$(call wasm_build,$(WASM_GPU_FEATURES),$(WASM_GPU_RUSTFLAGS),$(WASM_OUT_BASE)/wasm-webgpu,$(WEB_SRC_WEBGPU))
	@printf "$(BOLD)$(GREEN)✓ Done$(RESET) → $(WEB_SRC_WEBGPU)\n\n"

# Build all three variants
wasm-all: wasm wasm-webgl wasm-webgpu

build:
	pnpm build

# Remove wasm artefacts
clean:
	@cargo clean --manifest-path $(WASM_MANIFEST) --target $(WASM_TARGET)
	@rm -rf $(WASM_OUT_BASE)/wasm $(WASM_OUT_BASE)/wasm-simd $(WASM_OUT_BASE)/wasm-webgl $(WASM_OUT_BASE)/wasm-webgpu
