"""Author-side export of the three website tasks from the frozen Room 0 map."""
import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
VIZ = ROOT.parent / "Porter_Viz_Paper"
sys.path[:0] = [str(VIZ / "src"), str(ROOT.parent / "Porter" / "src")]

from porter_viz import OpenCLIPTextEncoder, load_reshotgraph_objects, precompute_task_schedules


def main():
    cfg = json.loads((VIZ / "configs/room0_demo.json").read_text())
    original = {t["id"]: t for t in cfg["tasks"]}
    tasks = [
        {**original["reading"], "description": "Find a comfortable chair, a book and a reading light."},
        {
            "id": "gallery",
            "title": "Art Display",
            "description": "Light the wall art and arrange a vase and plant nearby.",
            "requirements": [
                "a framed photograph on the wall",
                "a decorative vase",
                "a potted plant",
                "window blinds to open for natural light",
                "a light switch to illuminate the artwork",
            ],
        },
        {**original["departure"], "description": "Close the blinds, secure the door and check the lights."},
    ]
    emb = cfg["embedding"]
    objects = load_reshotgraph_objects(
        cfg["sources"]["snapshot"], cfg["sources"]["captions"], expected_clip_dim=emb["dimension"]
    )
    encoder = OpenCLIPTextEncoder(
        model_name=emb["model"], pretrained=emb["pretrained"], embedding_space=emb["space"], device="cpu"
    )
    plans = precompute_task_schedules(
        objects, tasks, embedding_space=emb["space"], text_encoder=encoder,
        scheduling=cfg["scheduling"], support=cfg["support"],
    )
    if not all(p["schedule"]["feasible"] for p in plans):
        raise ValueError("Infeasible task schedule")
    output = {
        "sourcePolicy": plans[0]["schedule"]["policy"],
        "budget": plans[0]["schedule"]["budgetBytes"],
        "tasks": [
            {
                "id": p["id"],
                "title": p["title"],
                "description": p["description"],
                "requirements": [r["text"] for r in p["requirements"]],
                "targetLocalIds": p["targetLocalIds"],
                "targetBytes": p["schedule"]["targetPayloadBytes"],
            }
            for p in plans
        ],
    }
    (ROOT / "src/data/tasks.json").write_text(json.dumps(output, indent=2) + "\n")
    for task in output["tasks"]:
        print(task["title"], task["targetBytes"], "bytes", task["targetLocalIds"])


if __name__ == "__main__":
    main()
