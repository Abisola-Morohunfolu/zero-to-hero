import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useDeferredValue, useMemo, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Clock3, Search } from "lucide-react";
import featuredImage from "@/assets/resources-featured-guide.png";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
const topics = ["CV", "Interviews", "Relocation", "Work Rights"];
const resourceCards = [
    {
        audience: "Candidate",
        readTime: "5 min read",
        title: "The 'UK Style' CV: A Modern Template",
        description: "Tailor your experience to match British recruitment standards with our proven editorial-style template.",
        topic: "CV",
    },
    {
        audience: "Candidate",
        readTime: "8 min read",
        title: "Navigating Salary Negotiations",
        description: "Understand market rates in London vs. regional hubs and how to discuss total compensation packages.",
        topic: "Interviews",
    },
    {
        audience: "Candidate",
        readTime: "12 min read",
        title: "First 30 Days: Relocation Checklist",
        description: "From NIN numbers to renting your first flat, we've broken down the essential logistics.",
        topic: "Relocation",
    },
];
const employerResources = [
    {
        title: "Assessing Readiness",
        description: "Frameworks for evaluating candidate adaptability and soft skills.",
    },
    {
        title: "Structuring Entry-Level Roles",
        description: "Best practices for mentorship and onboarding international graduates.",
    },
];
const footerColumns = [
    {
        heading: "Navigation",
        items: ["About", "Careers", "Process"],
    },
    {
        heading: "Legal",
        items: ["Privacy Policy", "Terms of Service"],
    },
    {
        heading: "Contact",
        items: ["Contact Us", "Support"],
    },
];
export function ResourcesPage() {
    const location = useLocation();
    const [query, setQuery] = useState("");
    const [selectedTopic, setSelectedTopic] = useState(null);
    const deferredQuery = useDeferredValue(query.trim().toLowerCase());
    const isResourcesRoute = location.pathname === "/" || location.pathname === "/resources";
    const filteredResources = useMemo(() => {
        return resourceCards.filter((resource) => {
            const matchesTopic = selectedTopic ? resource.topic === selectedTopic : true;
            const haystack = `${resource.title} ${resource.description} ${resource.topic}`.toLowerCase();
            const matchesQuery = deferredQuery.length === 0 || haystack.includes(deferredQuery);
            return matchesTopic && matchesQuery;
        });
    }, [deferredQuery, selectedTopic]);
    return (_jsxs("main", { className: "min-h-screen bg-[#fff8ef] text-[#1e1b15]", children: [_jsx("header", { className: "border-b border-[#e6e2d3] bg-[#fffdf9]", children: _jsxs("div", { className: "mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8", children: [_jsx(Link, { className: "font-display text-[2rem] leading-none tracking-[-0.04em] text-[#142028]", to: "/", children: "Zero to Hero" }), _jsxs("nav", { className: "flex flex-wrap items-center gap-4 text-base text-[#5c666d] sm:gap-8", children: [_jsx(Link, { className: "transition-colors hover:text-[#142028]", to: "/auth", search: { role: "candidate", mode: "signup" }, children: "Candidates" }), _jsx(Link, { className: "transition-colors hover:text-[#142028]", to: "/auth", search: { role: "recruiter", mode: "signup" }, children: "Recruiters" }), _jsx("a", { className: "transition-colors hover:text-[#142028]", href: "#next-steps", children: "Process" }), _jsx(Link, { className: cn("border-b-2 pb-1 transition-colors", isResourcesRoute ? "border-[#d4af37] text-[#142028]" : "border-transparent text-[#5c666d] hover:text-[#142028]"), to: "/resources", children: "Resources" })] }), _jsxs("div", { className: "flex flex-wrap items-center gap-3", children: [_jsx(Link, { className: "text-base text-[#142028] transition-colors hover:text-[#00060d]", to: "/auth", search: { role: "candidate", mode: "login" }, children: "Sign In" }), _jsx(Link, { className: cn(buttonVariants(), "h-10 rounded-[4px] bg-[#142028] px-6 text-base font-medium !text-white hover:bg-[#00060d]"), to: "/auth", search: { role: "candidate", mode: "signup" }, children: "Get Started" })] })] }) }), _jsx("section", { className: "mx-auto max-w-[1280px] px-4 pb-16 pt-16 sm:px-6 lg:px-8", children: _jsxs("div", { className: "max-w-[768px] space-y-6", children: [_jsxs("div", { className: "space-y-4", children: [_jsx("h1", { className: "font-display text-[2.7rem] leading-[1.1] tracking-[-0.03em] text-[#1e1b15] sm:text-[3.75rem]", children: "Practical career and relocation guides" }), _jsx("p", { className: "max-w-[48rem] text-lg leading-[1.8] text-[#43474b]", children: "Short, useful resources for getting ready to work and settle in the UK." })] }), _jsxs("div", { className: "flex flex-col gap-4 pt-4 sm:flex-row sm:items-center", children: [_jsxs("div", { className: "relative w-full max-w-[384px]", children: [_jsx(Search, { className: "pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#6b7280]" }), _jsx(Input, { "aria-label": "Search resources", className: "h-[59px] rounded-[4px] border-[#c4c7cb] pl-10 pr-4 text-base", placeholder: "Search resources...", value: query, onChange: (event) => setQuery(event.target.value) })] }), _jsx(Link, { className: cn(buttonVariants({ size: "lg" }), "h-14 rounded-[4px] bg-[#00060d] px-10 text-base font-medium !text-white hover:bg-[#142028]"), to: "/auth", search: { role: "candidate", mode: "signup" }, children: "Create free account" })] }), _jsx("div", { className: "flex flex-wrap gap-2 pt-2", children: topics.map((topic) => {
                                const isActive = selectedTopic ? selectedTopic === topic : topic === "CV";
                                return (_jsx("button", { "aria-pressed": selectedTopic === topic, className: cn("cursor-pointer rounded-[12px] px-4 py-[5px] text-[0.75rem] font-semibold uppercase tracking-[0.16em] transition-colors", isActive ? "bg-[#adeef2] text-[#2b6e72]" : "bg-[#e8e2d7] text-[#43474b]"), type: "button", onClick: () => setSelectedTopic((current) => (current === topic ? null : topic)), children: topic }, topic));
                            }) })] }) }), _jsx("section", { className: "mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8", children: _jsx(Card, { className: "overflow-hidden rounded-none border-[#e8e2d7] bg-white shadow-none", children: _jsxs("div", { className: "grid lg:grid-cols-2", children: [_jsx("div", { className: "min-h-[320px] overflow-hidden", children: _jsx("img", { alt: "London skyline at dusk", className: "h-full w-full object-cover", loading: "lazy", src: featuredImage }) }), _jsxs("div", { className: "flex flex-col justify-center gap-8 p-8 sm:p-12 lg:p-16", children: [_jsxs("div", { className: "space-y-5", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#b27c17]", children: "Featured Guide" }), _jsx("h2", { className: "font-display max-w-[28rem] text-[2rem] leading-[1.2] tracking-[-0.02em] text-[#1e1b15] sm:text-[2.25rem]", children: "Mastering the UK Skilled Worker Visa Process 2024" }), _jsx("p", { className: "max-w-[28rem] text-lg leading-[1.8] text-[#43474b]", children: "Everything you need to know about the latest policy updates, salary thresholds, and documentation required for a smooth transition to your new role." })] }), _jsxs("a", { className: "inline-flex w-fit items-center gap-2 border-b-2 border-[#00060d] pb-1 text-base text-[#00060d]", href: "#next-steps", children: ["Read guide", _jsx(ArrowRight, { className: "size-4" })] })] })] }) }) }), _jsxs("section", { className: "mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8", children: [_jsx("div", { className: "grid gap-6 xl:grid-cols-3", children: filteredResources.map((resource) => (_jsxs(Card, { className: "rounded-none border-[#c4c7cb] bg-[#fff8ef] shadow-none", children: [_jsxs(CardHeader, { className: "space-y-6 p-6", children: [_jsxs("div", { className: "flex items-center justify-between gap-4", children: [_jsx(Badge, { className: "rounded-[2px] px-2 py-[3px] tracking-[0.12em]", children: resource.audience }), _jsxs("div", { className: "flex items-center gap-1 text-sm text-[#74777b]", children: [_jsx(Clock3, { className: "size-[15px]" }), _jsx("span", { children: resource.readTime })] })] }), _jsx(CardTitle, { className: "text-[2rem] leading-[1.4] sm:text-[2.1rem] lg:text-[1.5rem]", children: resource.title })] }), _jsxs(CardContent, { className: "space-y-10 px-6 pb-6", children: [_jsx(CardDescription, { className: "text-base leading-6 text-[#43474b]", children: resource.description }), _jsxs("a", { className: "inline-flex items-center gap-2 text-base text-[#00060d]", href: "#next-steps", children: ["Read guide", _jsx(ArrowRight, { className: "size-[13px]" })] })] })] }, resource.title))) }), filteredResources.length === 0 ? (_jsx(Card, { className: "mt-6 rounded-none border-dashed border-[#c4c7cb] bg-[#fff8ef] shadow-none", children: _jsx(CardContent, { className: "p-6 text-base text-[#5c666d]", children: "No guides match that search yet. Try a broader term or reset the highlighted topic." }) })) : null] }), _jsx("section", { className: "mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8", children: _jsxs("div", { className: "grid gap-8 rounded-[8px] bg-[#142028] p-8 text-white lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:p-16", children: [_jsxs("div", { className: "space-y-5", children: [_jsx("p", { className: "text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#ffddb0]", children: "For Employers" }), _jsx("h2", { className: "font-display text-[2rem] leading-[1.3] tracking-[-0.02em]", children: "Hire with confidence" }), _jsx("p", { className: "max-w-[22rem] text-base leading-6 text-[#7b8892]", children: "Resources designed to help companies attract and integrate international talent effectively." })] }), _jsx("div", { className: "grid gap-6 md:grid-cols-2", children: employerResources.map((resource) => (_jsx(Card, { className: "rounded-none border-0 bg-white/10 text-white shadow-none", children: _jsxs(CardContent, { className: "space-y-4 p-6", children: [_jsx("h3", { className: "font-display text-[1.125rem] leading-[1.6]", children: resource.title }), _jsx("p", { className: "text-base leading-6 text-[#7b8892]", children: resource.description }), _jsx(ArrowRight, { className: "size-4 text-white" })] }) }, resource.title))) })] }) }), _jsx("section", { className: "bg-[#eee7dc]", id: "next-steps", children: _jsxs("div", { className: "mx-auto max-w-[1280px] px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-20", children: [_jsxs("div", { className: "mx-auto max-w-[42rem] space-y-4", children: [_jsx("h2", { className: "font-display text-[2rem] leading-[1.2] tracking-[-0.02em] text-[#1e1b15] sm:text-[2.25rem]", children: "Want a personalized next step list?" }), _jsx("p", { className: "text-lg leading-[1.8] text-[#43474b]", children: "Join 5,000+ candidates who have simplified their UK career journey with our customized relocation planner and job match alerts." })] }), _jsxs("div", { className: "mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row", children: [_jsx(Link, { className: cn(buttonVariants({ size: "lg" }), "inline-flex h-[62px] rounded-[4px] bg-[#00060d] px-16 text-lg font-medium !text-white hover:bg-[#142028]"), to: "/auth", search: { role: "candidate", mode: "signup" }, children: "Create free account" }), _jsx(Button, { className: "h-[63px] rounded-[4px] border-[#00060d] px-16 text-lg text-[#00060d] hover:bg-white", variant: "outline", children: "Learn more" })] })] }) }), _jsxs("footer", { className: "border-t border-[#e6e2d3] bg-[#f2efe6]", children: [_jsxs("div", { className: "mx-auto grid max-w-[1280px] gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8", children: [_jsxs("div", { className: "space-y-6", children: [_jsx("h3", { className: "font-display text-[1.5rem] leading-none text-[#142028]", children: "Zero to Hero" }), _jsx("p", { className: "max-w-[18rem] text-sm leading-5 tracking-[0.025em] text-[#5c666d]", children: "Empowering the next generation of global talent to thrive in the UK's most innovative companies." })] }), footerColumns.map((column) => (_jsxs("div", { className: "space-y-6", children: [_jsx("h4", { className: "font-display text-base text-[#142028]", children: column.heading }), _jsx("div", { className: "space-y-4 text-sm tracking-[0.025em] text-[#5c666d]", children: column.items.map((item) => (_jsx("p", { children: item }, item))) })] }, column.heading)))] }), _jsx("div", { className: "border-t border-[#e6e2d3]", children: _jsx("div", { className: "mx-auto max-w-[1280px] px-4 py-8 text-sm tracking-[0.025em] text-[#5c666d] sm:px-6 lg:px-8", children: "\u00A9 2024 Zero to Hero. All rights reserved." }) })] })] }));
}
