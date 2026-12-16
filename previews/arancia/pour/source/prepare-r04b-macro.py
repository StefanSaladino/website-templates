"""R04B: render a high-resolution detail plate with identical R03B camera,
geometry, cache and materials. The opening remains the tested 512px plate.
The macro is an optical source, not a replacement for the held state.
"""
from pathlib import Path
import sys,subprocess
root=Path(sys.argv[1]);s=root/"source"
subprocess.run([sys.executable,str(s/"prepare-r03b-fluid.py"),str(root)],check=True)
camera=(s/"r03b-camera.generated.cpp").read_text()
a=camera.index('    if(string(argv[4])!="frames")return 2;')
camera=camera[:a]+r"""    if(string(argv[4])!="frames")return 2;
    CameraStudy scene(w);vector<unsigned char> pixels(w*w*3);
    scene.renderFrame(444,states,pixels.data());
    fwrite(pixels.data(),1,pixels.size(),stdout);
}
"""
(s/"r04b-macro.generated.cpp").write_text(camera)
print("R04B macro uses the exact R03B final source frame.")
