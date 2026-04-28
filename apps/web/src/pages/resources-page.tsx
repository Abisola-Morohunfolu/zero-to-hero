import { useDeferredValue, useMemo, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Clock3, Search } from "lucide-react";

import featuredImage from "@/assets/resources-featured-guide.png";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const topics = ["CV", "Interviews", "Relocation", "Work Rights"] as const;

const resourceCards = [
  {
    audience: "Candidate",
    readTime: "5 min read",
    title: "The 'UK Style' CV: A Modern Template",
    description:
      "Tailor your experience to match British recruitment standards with our proven editorial-style template.",
    topic: "CV",
  },
  {
    audience: "Candidate",
    readTime: "8 min read",
    title: "Navigating Salary Negotiations",
    description:
      "Understand market rates in London vs. regional hubs and how to discuss total compensation packages.",
    topic: "Interviews",
  },
  {
    audience: "Candidate",
    readTime: "12 min read",
    title: "First 30 Days: Relocation Checklist",
    description:
      "From NIN numbers to renting your first flat, we've broken down the essential logistics.",
    topic: "Relocation",
  },
] as const;

const employerResources = [
  {
    title: "Assessing Readiness",
    description: "Frameworks for evaluating candidate adaptability and soft skills.",
  },
  {
    title: "Structuring Entry-Level Roles",
    description: "Best practices for mentorship and onboarding international graduates.",
  },
] as const;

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
] as const;

export function ResourcesPage() {
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [selectedTopic, setSelectedTopic] = useState<(typeof topics)[number] | null>(null);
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

  return (
    <main className="min-h-screen bg-[#fff8ef] text-[#1e1b15]">
      <header className="border-b border-[#e6e2d3] bg-[#fffdf9]">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-6 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
          <Link className="font-display text-[2rem] leading-none tracking-[-0.04em] text-[#142028]" to="/">
            Zero to Hero
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-base text-[#5c666d] sm:gap-8">
            <Link className="transition-colors hover:text-[#142028]" to="/auth" search={{ role: "candidate", mode: "signup" }}>
              Candidates
            </Link>
            <Link className="transition-colors hover:text-[#142028]" to="/auth" search={{ role: "recruiter", mode: "signup" }}>
              Recruiters
            </Link>
            <a className="transition-colors hover:text-[#142028]" href="#next-steps">
              Process
            </a>
            <Link
              className={cn(
                "border-b-2 pb-1 transition-colors",
                isResourcesRoute ? "border-[#d4af37] text-[#142028]" : "border-transparent text-[#5c666d] hover:text-[#142028]",
              )}
              to="/resources"
            >
              Resources
            </Link>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <Link className="text-base text-[#142028] transition-colors hover:text-[#00060d]" to="/auth" search={{ role: "candidate", mode: "login" }}>
              Sign In
            </Link>
            <Link
              className={cn(
                buttonVariants(),
                "h-10 rounded-[4px] bg-[#142028] px-6 text-base font-medium !text-white hover:bg-[#00060d]",
              )}
              to="/auth"
              search={{ role: "candidate", mode: "signup" }}
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-[1280px] px-4 pb-16 pt-16 sm:px-6 lg:px-8">
        <div className="max-w-[768px] space-y-6">
          <div className="space-y-4">
            <h1 className="font-display text-[2.7rem] leading-[1.1] tracking-[-0.03em] text-[#1e1b15] sm:text-[3.75rem]">
              Practical career and relocation guides
            </h1>
            <p className="max-w-[48rem] text-lg leading-[1.8] text-[#43474b]">
              Short, useful resources for getting ready to work and settle in the UK.
            </p>
          </div>

          <div className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-center">
            <div className="relative w-full max-w-[384px]">
              <Search className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#6b7280]" />
              <Input
                aria-label="Search resources"
                className="h-[59px] rounded-[4px] border-[#c4c7cb] pl-10 pr-4 text-base"
                placeholder="Search resources..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>

            <Link
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-14 rounded-[4px] bg-[#00060d] px-10 text-base font-medium !text-white hover:bg-[#142028]",
              )}
              to="/auth"
              search={{ role: "candidate", mode: "signup" }}
            >
              Create free account
            </Link>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {topics.map((topic) => {
              const isActive = selectedTopic ? selectedTopic === topic : topic === "CV";

              return (
                <button
                  key={topic}
                  aria-pressed={selectedTopic === topic}
                  className={cn(
                    "cursor-pointer rounded-[12px] px-4 py-[5px] text-[0.75rem] font-semibold uppercase tracking-[0.16em] transition-colors",
                    isActive ? "bg-[#adeef2] text-[#2b6e72]" : "bg-[#e8e2d7] text-[#43474b]",
                  )}
                  type="button"
                  onClick={() => setSelectedTopic((current) => (current === topic ? null : topic))}
                >
                  {topic}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8">
        <Card className="overflow-hidden rounded-none border-[#e8e2d7] bg-white shadow-none">
          <div className="grid lg:grid-cols-2">
            <div className="min-h-[320px] overflow-hidden">
              <img
                alt="London skyline at dusk"
                className="h-full w-full object-cover"
                loading="lazy"
                src={featuredImage}
              />
            </div>

            <div className="flex flex-col justify-center gap-8 p-8 sm:p-12 lg:p-16">
              <div className="space-y-5">
                <p className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#b27c17]">
                  Featured Guide
                </p>
                <h2 className="font-display max-w-[28rem] text-[2rem] leading-[1.2] tracking-[-0.02em] text-[#1e1b15] sm:text-[2.25rem]">
                  Mastering the UK Skilled Worker Visa Process 2024
                </h2>
                <p className="max-w-[28rem] text-lg leading-[1.8] text-[#43474b]">
                  Everything you need to know about the latest policy updates, salary thresholds, and
                  documentation required for a smooth transition to your new role.
                </p>
              </div>

              <a className="inline-flex w-fit items-center gap-2 border-b-2 border-[#00060d] pb-1 text-base text-[#00060d]" href="#next-steps">
                Read guide
                <ArrowRight className="size-4" />
              </a>
            </div>
          </div>
        </Card>
      </section>

      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 xl:grid-cols-3">
          {filteredResources.map((resource) => (
            <Card key={resource.title} className="rounded-none border-[#c4c7cb] bg-[#fff8ef] shadow-none">
              <CardHeader className="space-y-6 p-6">
                <div className="flex items-center justify-between gap-4">
                  <Badge className="rounded-[2px] px-2 py-[3px] tracking-[0.12em]">{resource.audience}</Badge>
                  <div className="flex items-center gap-1 text-sm text-[#74777b]">
                    <Clock3 className="size-[15px]" />
                    <span>{resource.readTime}</span>
                  </div>
                </div>

                <CardTitle className="text-[2rem] leading-[1.4] sm:text-[2.1rem] lg:text-[1.5rem]">
                  {resource.title}
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-10 px-6 pb-6">
                <CardDescription className="text-base leading-6 text-[#43474b]">
                  {resource.description}
                </CardDescription>
                <a className="inline-flex items-center gap-2 text-base text-[#00060d]" href="#next-steps">
                  Read guide
                  <ArrowRight className="size-[13px]" />
                </a>
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredResources.length === 0 ? (
          <Card className="mt-6 rounded-none border-dashed border-[#c4c7cb] bg-[#fff8ef] shadow-none">
            <CardContent className="p-6 text-base text-[#5c666d]">
              No guides match that search yet. Try a broader term or reset the highlighted topic.
            </CardContent>
          </Card>
        ) : null}
      </section>

      <section className="mx-auto max-w-[1280px] px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 rounded-[8px] bg-[#142028] p-8 text-white lg:grid-cols-[0.9fr_1.1fr] lg:items-start lg:p-16">
          <div className="space-y-5">
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.16em] text-[#ffddb0]">
              For Employers
            </p>
            <h2 className="font-display text-[2rem] leading-[1.3] tracking-[-0.02em]">Hire with confidence</h2>
            <p className="max-w-[22rem] text-base leading-6 text-[#7b8892]">
              Resources designed to help companies attract and integrate international talent effectively.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {employerResources.map((resource) => (
              <Card key={resource.title} className="rounded-none border-0 bg-white/10 text-white shadow-none">
                <CardContent className="space-y-4 p-6">
                  <h3 className="font-display text-[1.125rem] leading-[1.6]">{resource.title}</h3>
                  <p className="text-base leading-6 text-[#7b8892]">{resource.description}</p>
                  <ArrowRight className="size-4 text-white" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#eee7dc]" id="next-steps">
        <div className="mx-auto max-w-[1280px] px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-20">
          <div className="mx-auto max-w-[42rem] space-y-4">
            <h2 className="font-display text-[2rem] leading-[1.2] tracking-[-0.02em] text-[#1e1b15] sm:text-[2.25rem]">
              Want a personalized next step list?
            </h2>
            <p className="text-lg leading-[1.8] text-[#43474b]">
              Join 5,000+ candidates who have simplified their UK career journey with our customized
              relocation planner and job match alerts.
            </p>
          </div>

          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              className={cn(
                buttonVariants({ size: "lg" }),
                "inline-flex h-[62px] rounded-[4px] bg-[#00060d] px-16 text-lg font-medium !text-white hover:bg-[#142028]",
              )}
              to="/auth"
              search={{ role: "candidate", mode: "signup" }}
            >
              Create free account
            </Link>
            <Button
              className="h-[63px] rounded-[4px] border-[#00060d] px-16 text-lg text-[#00060d] hover:bg-white"
              variant="outline"
            >
              Learn more
            </Button>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#e6e2d3] bg-[#f2efe6]">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="space-y-6">
            <h3 className="font-display text-[1.5rem] leading-none text-[#142028]">Zero to Hero</h3>
            <p className="max-w-[18rem] text-sm leading-5 tracking-[0.025em] text-[#5c666d]">
              Empowering the next generation of global talent to thrive in the UK's most innovative
              companies.
            </p>
          </div>

          {footerColumns.map((column) => (
            <div key={column.heading} className="space-y-6">
              <h4 className="font-display text-base text-[#142028]">{column.heading}</h4>
              <div className="space-y-4 text-sm tracking-[0.025em] text-[#5c666d]">
                {column.items.map((item) => (
                  <p key={item}>{item}</p>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-[#e6e2d3]">
          <div className="mx-auto max-w-[1280px] px-4 py-8 text-sm tracking-[0.025em] text-[#5c666d] sm:px-6 lg:px-8">
            © 2024 Zero to Hero. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}
