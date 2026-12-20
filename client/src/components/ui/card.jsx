export function Card({ children, className = "", ...props }) {
    return (
        <div
            className={`bg-white border border-gray-200 rounded-2xl shadow-sm ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardContent({ children, className = "", ...props }) {
    return (
        <div className={`p-6 ${className}`} {...props}>
            {children}
        </div>
    );
}

export function CardHeader({ children, className = "", ...props }) {
    return (
        <div
            className={`p-6 pb-0 flex flex-col space-y-1.5 ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}

export function CardTitle({ children, className = "", ...props }) {
    return (
        <h3
            className={`text-lg font-semibold leading-none tracking-tight text-slate-900 ${className}`}
            {...props}
        >
            {children}
        </h3>
    );
}