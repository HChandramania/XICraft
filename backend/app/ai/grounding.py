"""Constrained synthesis: no model-authored assertion reaches the public response."""
from .schemas import AnalysisSelection


def validate_selection(selection: AnalysisSelection, bundle) -> None:
    sections = [s.section for s in selection.sections]
    if len(set(sections)) != len(sections) or set(sections) != set(bundle.allowed):
        raise ValueError("Section mismatch")
    for section in selection.sections:
        ids = section.evidence_ids
        if len(set(ids)) != len(ids) or not set(ids) <= set(bundle.allowed[section.section]):
            raise ValueError("Unsupported evidence or section attribution")
        if not set(bundle.required.get(section.section, ())) <= set(ids):
            raise ValueError("Required qualification omitted")
