/* ==========================================
   ResuAI PDF Export & Print Engine
   ========================================== */

class PDFExporter {
    static exportToPDF(elementId, filename = "My_AI_Resume.pdf") {
        const element = document.getElementById(elementId);
        if (!element) {
            alert("Error: Resume preview element not found.");
            return;
        }

        if (typeof html2pdf !== "undefined") {
            const opt = {
                margin:       [0.4, 0.4, 0.4, 0.4],
                filename:     filename,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, useCORS: true, letterRendering: true },
                jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
            };

            html2pdf().set(opt).from(element).save().then(() => {
                if (window.app) window.app.showToast("PDF downloaded successfully!", "success");
            }).catch(err => {
                console.warn("html2pdf failed, falling back to window.print():", err);
                window.print();
            });
        } else {
            window.print();
        }
    }
}
