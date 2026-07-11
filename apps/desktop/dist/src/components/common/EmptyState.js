import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "../../lib/utils";
export function EmptyState({ icon, title, description, action, className }) {
    return (_jsxs("div", { className: cn("flex flex-col items-center justify-center text-center p-8 h-full min-h-[400px]", className), children: [icon && _jsx("div", { className: "mb-4 text-muted", children: icon }), _jsx("h3", { className: "mb-2 text-lg font-semibold text-primary", children: title }), description && _jsx("p", { className: "mb-6 text-sm text-secondary max-w-sm", children: description }), action && _jsx("div", { children: action })] }));
}
