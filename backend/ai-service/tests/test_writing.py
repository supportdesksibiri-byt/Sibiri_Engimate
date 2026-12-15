import json

from app.routers.writing import SYSTEM, parse, within

TEXT = "The experiment were performed in the laboratory and the result are good."


def reply(**over):
    return json.dumps({"summary": "Clear, but check your verbs.", **over})


def test_keeps_real_fixes_once():
    fix = {"wrong": "experiment were", "right": "experiment was", "why": "singular"}
    result = parse(
        reply(
            fixes=[
                fix,
                fix,
                {"wrong": "words never written", "right": "x"},
                {"wrong": "laboratory", "right": "laboratory"},
                {"wrong": "", "right": "x"},
            ],
            suggestions=["Add the readings.", "  "],
        ),
        TEXT,
    )
    assert result and [f.wrong for f in result.fixes] == ["experiment were"]
    assert result.suggestions == ["Add the readings."]


def test_drops_overlapping_fixes():
    fixes = [
        {"wrong": "the result are", "right": "the result is"},
        {"wrong": "result are", "right": "result is"},
        {"wrong": "The experiment were performed in the laboratory and the result are", "right": "x"},
        {"wrong": "experiment were", "right": "experiment was"},
    ]
    result = parse(reply(fixes=fixes), TEXT)
    assert result and [f.wrong for f in result.fixes] == ["the result are", "experiment were"]


def test_overlap_means_whole_words():
    assert within("result are", "the result are good")
    assert not within("he", "the cat")


def test_rejects_unusable_replies():
    for text in ["nope", "[]", "{}", reply(summary="  ")]:
        assert parse(text, TEXT) is None


def test_prompt_formats():
    assert "an email" in SYSTEM.format(kind="an email")
