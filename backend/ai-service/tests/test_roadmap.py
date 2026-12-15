import json

from app.routers.roadmap import parse


def year(n, **over):
    return {"year": n, "skills": ["C"], "projects": ["Calculator"], "prepare": ["Make a resume"], **over}


def test_orders_the_years_and_cleans_items():
    years = [year(2), year(1, skills=[" C ", "", 5]), year(4), year(3)]
    result = parse(json.dumps({"years": years}))
    assert result and [y.year for y in result.years] == [1, 2, 3, 4]
    assert result.years[0].skills == ["C"]


def test_rejects_unusable_replies():
    missing_year = [year(1), year(2), year(3)]
    empty_part = [year(1), year(2), year(3), year(4, projects=[])]
    bad = ["nope", "[]", "{}", '{"years": [5]}', '{"years": [{"year": "x"}]}']
    for reply in bad + [json.dumps({"years": y}) for y in (missing_year, empty_part)]:
        assert parse(reply) is None
