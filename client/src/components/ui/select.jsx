export default function Select({
                                   label,
                                   value,
                                   onChange,
                                   name,
                                   options = [], // Array of { value, label }
                                   error,
                                   className = "",
                                   placeholder = "Select an option",
                               }) {
    return (
        <div className="w-full">
            {/* Label */}
            {label && (
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    {label}
                </label>
            )}

            {/* Select Container (Useful for adding custom dropdown arrows if needed) */}
            <div className="relative">
                <select
                    name={name}
                    value={value}
                    onChange={onChange}
                    className={`
                        w-full px-4 py-2.5
                        rounded-full border
                        border-gray-200
                        bg-white
                        text-gray-900
                        shadow-sm
                        transition-all duration-200
                        cursor-pointer
                        appearance-none /* Removes default browser styling for a cleaner look */
    
                        focus:outline-none
                        focus:ring-2
                        focus:ring-black/10
                        focus:border-black
    
                        hover:border-gray-300
    
                        ${error ? "border-red-400 focus:ring-red-100" : ""}
                        ${className}
                    `}
                >
                    {/* Placeholder option */}
                    {placeholder && (
                        <option value="" disabled>
                            {placeholder}
                        </option>
                    )}

                    {/* Dynamic options map */}
                    {options.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>

                {/* Custom Dropdown Arrow to keep it consistent across browsers */}
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                    <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                    </svg>
                </div>
            </div>

            {/* Error message */}
            {error && (
                <p className="text-sm text-red-500 mt-1">{error}</p>
            )}
        </div>
    );
}