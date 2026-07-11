import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { cn } from "../../lib/utils";
export function PageHeader({ title, description, children, className }) {
    return (_jsxs("div", { className: cn("flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6", className), children: [_jsxs("div", { children: [_jsx("h1", { className: "text-2xl font-semibold tracking-tight text-primary", children: title }), description && _jsx("p", { className: "text-sm text-secondary mt-1", children: description })] }), children && _jsx("div", { className: "flex items-center gap-2", children: children })] }));
}
