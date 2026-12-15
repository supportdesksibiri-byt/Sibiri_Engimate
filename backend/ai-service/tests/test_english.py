import json

from app.routers.english import parse

ANSWER = "I am study in college since two year."


def reply(**over):
    return json.dumps({"score": 5, "corrected": "I have studied in college for two years.", **over})


def test_keeps_real_mistakes_only():
    result = parse(
        reply(
            mistakes=[
                {"wrong": "I am study", "right": "I have been studying", "why": "tense"},
                {"wrong": "words never written", "right": "x"},
                {"wrong": "college", "right": "college"},
                {"wrong": "", "right": "x"},
            ]
        ),
        ANSWER,
    )
    assert result and [m.wrong for m in result.mistakes] == ["I am study"]


def test_keeps_score_in_range():
    assert parse(reply(score=14), ANSWER).score == 10
    assert parse(reply(score="7.6"), ANSWER).score == 8


def test_rejects_unusable_replies():
    for text in ["nope", "[]", "{}", reply(corrected="  "), reply(score="good")]:
        assert parse(text, ANSWER) is None
