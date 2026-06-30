# GroundingDINO + SAM-HQ Windows Setup

Purpose: local DINO/SAM helper for `partial-image-edit`.

## What this stack does

- GroundingDINO: text prompt -> target bbox candidates.
- SAM-HQ: bbox/point prompt -> detailed edge mask.
- In the current workflow, DINO is used first to locate the original edit area and crop bbox; SAM-HQ is normally used **after generation** to mask the new generated content when contour paste-back is appropriate.
- The stack creates candidate `bbox`, `mask`, `mask_preview_red.png`, and inspection crops. It does not replace crop/mask/final gates.
- Do not treat an original-image SAM mask as the default final keep-mask. Text replacement, pose/action changes, card/button rearrangement, and shape-changing edits usually use bbox paste-back instead.

## Model locations

Keep large weights outside the skill:

```text
models/segment_anything/
  grounding-dino/
    GroundingDINO_SwinT_OGC.cfg.py
    groundingdino_swint_ogc.pth
  sams/
    sam_hq_vit_b.pth
    sam_hq_vit_l.pth
```

Download/update models:

```powershell
$env:HTTP_PROXY='http://127.0.0.1:7897'   # only when the boss asks/when network needs proxy
$env:HTTPS_PROXY='http://127.0.0.1:7897'
powershell -ExecutionPolicy Bypass -File skills/partial-image-edit/scripts/download_segment_anything_models.ps1
```

## Tool workspace

Current local tool path:

```text
tools/segment-anything-mask/
  .venv/
  repos/GroundingDINO/
  repos/segment-anything/
  repos/segment-anything-hq/
  run_grounded_sam_hq.py
  run_sam_hq_prompt.py
```

Current verified Python:

```text
tools/segment-anything-mask/.venv/Scripts/python.exe
```

Verified environment on 2026-06-17:

```text
torch 2.5.1+cu121
cuda True
CUDA Toolkit 12.1
GPU NVIDIA GeForce RTX 4070 SUPER
GroundingDINO _C import OK
```

## Windows build requirements

Installed/needed:

- Visual Studio 2022 Build Tools with C++ workload.
- CMake.
- CUDA Toolkit 12.1 when torch is `cu121`.
- `TORCH_CUDA_ARCH_LIST=8.9` for RTX 4070 SUPER.

Use a `.bat` wrapper rather than inline PowerShell for `Program Files (x86)` paths.

Important env:

```bat
set "CUDA_HOME=C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v12.1"
set "CUDA_PATH=C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v12.1"
set "PATH=C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v12.1\bin;C:\Program Files\CMake\bin;%PATH%"
set "TORCH_CUDA_ARCH_LIST=8.9"
set "DISTUTILS_USE_SDK=1"
set "MSSdk=1"
set "MAX_JOBS=1"
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
```

## GroundingDINO setup.py Windows patch

`repos/GroundingDINO/setup.py` needs these local Windows compatibility patches:

1. Add CCCL include path when available, so CUDA headers can find `nv/target`:

```python
include_dirs = [extensions_dir]
cuda_cccl_include = os.path.join(sys.prefix, "Lib", "site-packages", "nvidia", "cuda_cccl", "include")
if os.path.isdir(cuda_cccl_include):
    include_dirs.append(cuda_cccl_include)
```

2. Add compile flags for current CUDA/MSVC combination:

```python
extra_compile_args = {"cxx": ["/D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH"]}

extra_compile_args["nvcc"] = [
    "-allow-unsupported-compiler",
    "-D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH",
    "-DCUDA_HAS_FP16=1",
    "-D__CUDA_NO_HALF_OPERATORS__",
    "-D__CUDA_NO_HALF_CONVERSIONS__",
    "-D__CUDA_NO_HALF2_OPERATORS__",
]
```

3. Install CCCL if `cuda_fp16.hpp` errors on `nv/target`:

```powershell
$env:HTTP_PROXY='http://127.0.0.1:7897'
$env:HTTPS_PROXY='http://127.0.0.1:7897'
tools/segment-anything-mask/.venv/Scripts/python.exe -m pip install --upgrade nvidia-cuda-cccl-cu12==12.9.27
```

## Build command

Recommended: use `work/partial-edits/build_groundingdino_ext_verbose.bat` or create equivalent `.bat`:

```bat
@echo on
setlocal
set "HTTP_PROXY=http://127.0.0.1:7897"
set "HTTPS_PROXY=http://127.0.0.1:7897"
set "CUDA_HOME=C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v12.1"
set "CUDA_PATH=C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v12.1"
set "PATH=C:\Program Files\NVIDIA GPU Computing Toolkit\CUDA\v12.1\bin;C:\Program Files\CMake\bin;%PATH%"
set "TORCH_CUDA_ARCH_LIST=8.9"
set "DISTUTILS_USE_SDK=1"
set "MSSdk=1"
set "MAX_JOBS=1"
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
cd /d "{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\repos\GroundingDINO"
"{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\.venv\Scripts\python.exe" -m pip uninstall -y groundingdino
"{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\.venv\Scripts\python.exe" setup.py clean --all
"{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\.venv\Scripts\python.exe" -m pip install -v --no-build-isolation --no-cache-dir -e .
```

## Verify imports

```bat
call "C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\VC\Auxiliary\Build\vcvars64.bat"
cd /d "{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\repos\GroundingDINO"
"{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\.venv\Scripts\python.exe" -c "import torch; print('torch', torch.__version__, 'cuda', torch.cuda.is_available(), torch.version.cuda); import groundingdino; print('groundingdino ok', groundingdino.__file__); import groundingdino._C as C; print('_C ok', C.__file__)"
```

Expected successful `_C` path:

```text
repos/GroundingDINO/groundingdino/_C.cp310-win_amd64.pyd
```

## Run automatic mask

Use English/temp paths if OpenCV cannot read paths containing Chinese characters.

```powershell
$py='{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\.venv\Scripts\python.exe'
& $py '{{XIAOYU_WORKSPACE}}\tools\segment-anything-mask\run_grounded_sam_hq.py' `
  --image 'C:\path\to\input.png' `
  --text 'handheld fan' `
  --out 'C:\path\to\job\grounded-samhq' `
  --box-threshold 0.25 `
  --text-threshold 0.20 `
  --sam vit_b
```

Outputs:

- `bbox_preview.png`: DINO candidate boxes.
- `mask.png`: binary mask, white target / black unchanged.
- `mask_preview_red.png`: original image with red mask overlay and chosen bbox.
- `crop_from_mask.png`: quick inspection crop around mask bbox.
- `result.txt`: chosen box, DINO logit, SAM score, prompt, model.

2026-06-17 fan verification:

```text
image=work/partial-edits/20260617-handheld-fan-samhq-visionbox-v1/input.png
text=handheld fan
dino boxes=2
chosen box=[124.13, 402.63, 445.08, 1250.23]
dino logit=0.613
sam score=0.9689
mask_bbox=98,378,478,1276
out=work/partial-edits/20260617-grounded-samhq-verify-fan
```

## How to judge result

Passable candidate bbox/mask:

- For original-image pre-crop: DINO bbox targets the correct edit area, not the whole page or unrelated text; crop can be shown to the user for confirmation.
- For generated-image paste-back: SAM mask follows the newly generated content enough for `keep-mask` stitch.
- It may include small contamination; fix by text prompt, threshold, manual points, subtract masks, or switch to `vit_l`.
- If the edit is text/number/card/pose/action/shape-changing, prefer bbox paste-back; do not spend time forcing SAM to work.

Not passable:

- Bbox grabs half/whole image when the target is small.
- Mask eats hands/background/text that must remain unchanged.
- Mask misses the edited part or cuts off key edges/shadows.

For hand-held objects where hand and product touch:

1. If the object footprint stays stable, run product/object mask.
2. Run hand/skin mask as negative mask.
3. Subtract hand mask from product mask.
4. Manually inspect before using as final keep-mask.
5. If hand pose/contact changes, skip SAM keep-mask and use bbox paste-back or reviewed full-crop.

## Common errors

### `NameError: name '_C' is not defined`

GroundingDINO CUDA extension is not built/importable. Build `_C` as above.

### `cuda_fp16.hpp fatal error C1083: cannot open include file: nv/target`

Install/update CCCL and add its include directory to `setup.py`.

```powershell
python -m pip install --upgrade nvidia-cuda-cccl-cu12==12.9.27
```

### `unsupported Microsoft Visual Studio version`

Add nvcc flag:

```text
-allow-unsupported-compiler
```

### `STL1002: Unexpected compiler version, expected CUDA 12.4 or newer`

Add:

```text
-D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH
/D_ALLOW_COMPILER_AND_STL_VERSION_MISMATCH
```

### `OpenCV imread` fails on Chinese path

Copy input to an English temp path under `work/partial-edits/<timestamp>/input.png` and run there.

