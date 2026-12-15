import json

from app.routers.mindmap import parse


def test_keeps_a_good_mind_map():
    result = parse(json.dumps({"title": "Heat", "branches": [{"title": "A", "points": ["x"]}, {"title": "B", "points": ["y"]}]}))
    assert result and [b.title for b in result.branches] == ["A", "B"]


def test_drops_empty_branches_and_limits_size():
    branches = [{"title": f"B{i}", "points": ["p"] * 20} for i in range(20)] + [{"title": "", "points": ["p"]}]
    result = parse(json.dumps({"title": "T", "branches": branches}))
    assert result and len(result.branches) == 8 and len(result.branches[0].points) == 6


def test_rejects_unusable_replies():
    for text in ["not json", "[]", '{"title": "x"}', '{"title": "x", "branches": []}']:
        assert parse(text) is None
