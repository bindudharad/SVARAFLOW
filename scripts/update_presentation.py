import copy
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor

def update_presentation():
    input_path = Path(r"C:\Users\Bindudhara D\Downloads\FOXGLITCH_SVARAFLOW_PRASUNEX_Round2_Submission_Professional_v2.pptx")
    out_dir = Path(r"C:\Projects\SVARAFLOW\docs\presentation")
    out_dir.mkdir(parents=True, exist_ok=True)
    output_path1 = out_dir / "FOXGLITCH_SVARAFLOW_PRASUNEX_Round3_Submission_Final.pptx"
    output_path2 = Path(r"C:\Users\Bindudhara D\Downloads\FOXGLITCH_SVARAFLOW_PRASUNEX_Round3_Submission_Final.pptx")
    
    prs = Presentation(str(input_path))
    
    # 1. Update Title Slide (Slide 1)
    slide1 = prs.slides[0]
    for shape in slide1.shapes:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                if "ROUND 2" in p.text:
                    p.text = p.text.replace("ROUND 2", "ROUND 3  •  FINAL MVP SUBMISSION")
                if "PHONE-BASED ACOUSTIC SCREENING" in p.text:
                    p.text = "SMARTPHONE HYBRID ACOUSTIC & VIBRATION SCREENING"
    
    # 2. Update Slide 18 (Implementation Roadmap to 100% Delivered)
    slide18 = prs.slides[17]
    for shape in slide18.shapes:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                if "Build the closed loop first" in p.text:
                    p.text = "100% Executable MVP Delivered & End-to-End Verified"
                if "A focused MVP is more credible" in p.text:
                    p.text = "12/12 Backend tests passing  •  7/7 Frontend tests passing  •  Next.js 15 build verified"
                if "Record → quality check → compare" in p.text:
                    p.text = "VERIFIED CYCLE: Pump Registration → 10s Audio/Vibration Capture → Quality Gate → Asset Baseline → Hybrid Anomaly Screening → Community Priority → Work Order → Repair Findings → Before/After Verification."
    
    prs.save(str(output_path1))
    prs.save(str(output_path2))
    print(f"Successfully generated updated Round 3 presentations:\n- {output_path1}\n- {output_path2}")

if __name__ == "__main__":
    update_presentation()
