// Reading passages are plain text: a blank line starts a new paragraph. They are rendered as
// text, never as HTML, so stored markup can't run and the admin preview shows exactly what
// students see.
export default function PassageBody({ text, emptyText = null }) {
    if (!text) {
        return emptyText ? <p className="text-gray-400 italic">{emptyText}</p> : null;
    }

    return text.split("\n\n").map((paragraph, idx) => (
        <p key={idx} className="mb-4 leading-relaxed">
            {paragraph}
        </p>
    ));
}
