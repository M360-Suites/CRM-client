"use client";

import Image from "next/image";
import {
	Sidebar,
	SidebarContent,
	SidebarFooter,
	SidebarGroup,
	SidebarHeader,
	SidebarMenuButton,
	useSidebar,
} from "@/components/ui/sidebar";
import { useDashStore } from "@/stores/dash/dashboard_store";
import {
	LayoutGrid,
	Users,
	Building2,
	SquareKanban,
	CalendarCheck,
	Inbox,
	FileText,
	Sparkles,
	ChartColumn,
	LogOut,
	Settings,
	LineChart,
	Mails,
	Workflow,
} from "lucide-react";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";
import { CustomButton } from "../custom/common/customButton";
import { useLogout } from "@/hooks/auth/logout";
import CRMLOGO from "@/public/assets/crm-new-logo.png";

// comingSoon shows a "Soon" badge for modules that aren't built yet
const sideLinks: {
	name: string;
	icon: React.ElementType;
	url: string;
	comingSoon?: boolean;
}[] = [
	{
		name: "Dashboard",
		icon: LayoutGrid,
		url: "/dashboard",
	},
	{
		name: "Companies",
		icon: Building2,
		url: "/companies",
	},
	{
		name: "Contacts",
		icon: Users,
		url: "/contacts",
	},

	{
		name: "Pipelines",
		icon: SquareKanban,
		url: "/pipeline",
	},
	{
		name: "Task & Calendar",
		icon: CalendarCheck,
		url: "/tasks",
	},
	{
		name: "Documents",
		icon: FileText,
		url: "/documents",
	},
	{
		name: "Inbox",
		icon: Inbox,
		url: "/inbox",
	},
	{
		name: "AI Writer",
		icon: Sparkles,
		url: "/ai-writer",
	},
	{
		name: "Bulk Email",
		icon: Mails,
		url: "/bulk-email",
	},
	{
		name: "Automations",
		icon: Workflow,
		url: "/automations",
	},
	{
		name: "Analytics",
		icon: LineChart,
		url: "/analytics",
	},
	{
		name: "Report",
		icon: ChartColumn,
		url: "/report",
	},
];

const otherSides = [
	{
		name: "Settings",
		icon: Settings,
		url: "/settings",
	},
];

export function AppSidebar() {
	const router = useRouter();
	const currentPath = usePathname();
	const { activeLink, setActiveLink } = useDashStore();
	const { mutate: logoutUser, isPending } = useLogout();
	const { isMobile, setOpenMobile } = useSidebar();

	useEffect(() => {
		const allLinks = [...sideLinks, ...otherSides];
		const matchedLink = allLinks.find((link) =>
			currentPath?.startsWith(link.url),
		);
		if (matchedLink) {
			setActiveLink(matchedLink.url);
		}
	}, [currentPath, setActiveLink]);

	return (
		<Sidebar className="inset-0 h-full overflow-y-auto border-r border-[#e8e8e8]">
			<SidebarHeader className="lg:pt-15 pt-5 max-lg:px-7 flex items-start justify-start">
				<Image
					src={CRMLOGO}
					alt="crm_logo"
					width={800}
					height={800}
					className="lg:hidden h-11 w-auto object-contain"
				/>
			</SidebarHeader>
			<SidebarContent className="flex justify-start items-center">
				<SidebarGroup className="flex items-center gap-2">
					{sideLinks.map((link, index) => (
						<SidebarMenuButton
							key={index}
							className={` hover:bg-gray-100 [&_svg]:size-5 ${activeLink === link.url && "bg-[#E6F2FF] hover:bg-[#E6F2FF] [&_svg]:size-3"}`}
							onClick={() => {
								setActiveLink(link.url);
								router.push(`${link.url}`);
								if (isMobile) {
									setOpenMobile(false);
								}
							}}
						>
							{activeLink === link.url ? (
								<svg
									width="4"
									height="4"
									viewBox="0 0 8 8"
									fill="none"
									xmlns="http://www.w3.org/2000/svg"
								>
									<circle
										cx="4"
										cy="4"
										r="4"
										fill="#0076D6"
									/>
								</svg>
							) : (
								<link.icon
									className="h-5 w-5 hover:text-foreground"
									color={
										activeLink === link.url
											? "#0076D6"
											: "#0F172A"
									}
								/>
							)}
							<span
								className={`${activeLink === link.url ? "text-[#0076D6] text-sm font-medium" : "text-[#0F172A] text-sm"}`}
							>
								{link.name}
							</span>
							{link.comingSoon && (
								<span className="ml-auto rounded-full bg-[#FFF4D6] px-2 py-0.5 text-[10px] font-medium text-[#9A6A14]">
									Soon
								</span>
							)}
						</SidebarMenuButton>
					))}
				</SidebarGroup>

				<SidebarGroup className="flex items-center gap-2 border-t border-t-[#E6F2FF] ">
					{otherSides.map((link, index) => (
						<SidebarMenuButton
							key={index}
							className={` hover:bg-gray-100 [&_svg]:size-5 ${activeLink === link.url && "bg-[#E6F2FF] hover:bg-[#E6F2FF] [&_svg]:size-3"}`}
							onClick={() => {
								setActiveLink(link.url);
								router.push(`${link.url}`);
								if (isMobile) {
									setOpenMobile(false);
								}
							}}
						>
							{activeLink === link.url ? (
								<svg
									width="4"
									height="4"
									viewBox="0 0 8 8"
									fill="none"
									xmlns="http://www.w3.org/2000/svg"
								>
									<circle
										cx="4"
										cy="4"
										r="4"
										fill="#0076D6"
									/>
								</svg>
							) : (
								<link.icon
									className="h-5 w-5"
									color={
										activeLink === link.url
											? "#0076D6"
											: "#0F172A"
									}
								/>
							)}
							<span
								className={`${activeLink === link.url ? "text-[#0076D6] text-sm font-medium" : "text-[#0F172A] text-sm"}`}
							>
								{link.name}
							</span>
						</SidebarMenuButton>
					))}
				</SidebarGroup>
			</SidebarContent>
			<SidebarFooter className="pb-10 px-5 bg-transparent">
				<CustomButton
					variant="transparent"
					onClick={() => {
						logoutUser();
					}}
					className="px-5 py-4 flex items-center border-none justify-start flex-row gap-4"
				>
					<LogOut className="h-6 w-6" color={"#3A2418"} />
					<span className="text-base font-medium text-[#3A2418]">
						{isPending ? "Logging out..." : "Log out"}
					</span>
				</CustomButton>
			</SidebarFooter>
		</Sidebar>
	);
}
