import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "../../lib/utils";
export function SectionTitle({ title, description, className, ...props }) {
    return (_jsxs("div", { className: cn("mb-4", className), children: [_jsx("h2", { className: "text-lg font-medium text-primary tracking-tight", ...props, children: title }), description && _jsx("p", { className: "text-sm text-secondary mt-1", children: description })] }));
}
