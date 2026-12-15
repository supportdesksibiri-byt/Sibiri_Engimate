import json

from app.routers.viva import parse


def pair(n):
    return {"question": f"Question {n}?", "answer": f"Answer {n}."}


def test_keeps_complete_different_questions():
    items = [pair(1), pair(1), pair(2), {"question": "No answer?"}, "junk", pair(3)]
    result = parse(json.dumps({"questions": items}))
    assert result and [q.question for q in result.questions] == ["Question 1?", "Question 2?", "Question 3?"]


def test_rejects_unusable_replies():
    for reply in ["nope", "[]", "{}", '{"questions": 5}', json.dumps({"questions": [pair(1), pair(2)]})]:
        assert parse(reply) is None
