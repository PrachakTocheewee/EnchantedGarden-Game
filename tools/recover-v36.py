"""Recover only byte-identical V36 files from earlier ZIPs and verified overlays.
Run in an isolated worktree: python tools/recover-v36.py --output /tmp/v36 archive.zip
No networking, no deployment, no modification of input archives.
"""
import argparse, hashlib, json, pathlib, zipfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
def recover(manifest, archives, overlay, output):
    output=pathlib.Path(output).resolve()
    expected={f["path"]:f["sha1"] for f in manifest["files"]}
    recovered={}
    for archive in archives:
        with zipfile.ZipFile(archive) as z:
            for p,h in expected.items():
                for name in (p,"src/"+p):
                    try: b=z.read(name)
                    except KeyError: continue
                    if hashlib.sha1(b).hexdigest()==h:
                        recovered[p]=b
                        break
    for p,h in expected.items():
        f=pathlib.Path(overlay)/p
        if f.is_file():
            b=f.read_bytes()
            if hashlib.sha1(b).hexdigest()==h: recovered[p]=b
    output.mkdir(parents=True,exist_ok=True)
    for p,b in recovered.items():
        f=output/p
        if output not in f.resolve().parents: raise ValueError("invalid output path")
        f.parent.mkdir(parents=True,exist_ok=True)
        if f.exists() and f.read_bytes()!=b: raise ValueError("conflicting output "+p)
        f.write_bytes(b)
    missing=[{"path":p,"sha1":h} for p,h in expected.items() if p not in recovered]
    report={"deploymentId":manifest["deploymentId"],"verified":len(recovered),"total":len(expected),"missing":missing}
    (output/"recovery-report.json").write_text(json.dumps(report,indent=2)+"\n",encoding="utf-8")
    return report
if __name__=="__main__":
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("archives",nargs="+")
    a.add_argument("--output",required=True)
    a.add_argument("--manifest",default=str(ROOT/"docs/v36-source-manifest.json"))
    a.add_argument("--overlay",default=str(ROOT/"recovery/v36"))
    args=a.parse_args()
    result=recover(json.loads(pathlib.Path(args.manifest).read_text()),args.archives,args.overlay,args.output)
    print(json.dumps(result,indent=2))
    raise SystemExit(0 if not result["missing"] else 2)
