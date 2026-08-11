from app.main import SourceDocument, run_pipeline


def test_pipeline_finds_cross_document_contradiction():
    state = run_pipeline(
        [
            SourceDocument(name="requirements.md", content="The platform must require MFA for all administrators.", page_count=2),
            SourceDocument(name="policy.md", content="The platform must not require MFA for all administrators.", page_count=3),
        ]
    )
    assert len(state["requirements"]) == 2
    assert len(state["findings"]) == 1
    assert state["findings"][0]["evidence"][0]["document"] == "requirements.md"
    assert state["findings"][0]["evidence"][1]["page"] == 1


def test_pipeline_builds_dependency_graph():
    state = run_pipeline(
        [SourceDocument(name="api.md", content="The API gateway shall validate every request. The data layer must encrypt records.", page_count=1)]
    )
    assert state["graph"]["nodes"]
    assert state["graph"]["edges"]