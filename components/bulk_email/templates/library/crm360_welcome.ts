import { FONTS, bold, br, button, columns, h, hr, img, link, p, placeholder, starter, styled } from "./nodes";

// CRM360's own welcome email for new accounts, in the brand blue with the
// CRM360 logo (public/assets/templates/crm360-logo.png)
const BLUE = "#0091FE";
const INK = "#0F172A";
const APP = "https://app.crm360online.com";

const step = (icon: string, title: string, text: string, cta: string, href: string) => [
	img(placeholder(icon), "", { width: 56, align: "left" }),
	h(3, styled({ color: INK, size: 17 }, title)),
	p(styled({ size: 14 }, text)),
	p(bold(link(href, `${cta} →`))),
];

export default starter({
	id: "crm360-welcome",
	name: "Welcome to CRM360",
	description:
		"Greet a new customer with the CRM360 logo, a pipeline illustration and three clear first steps to get set up.",
	category: "starting",
	style: {
		background_color: "#EEF4FB",
		content_background: "#FFFFFF",
		content_radius: 16,
		font_family: FONTS.modern,
		link_color: BLUE,
	},
	header: {
		background_color: "#FFFFFF",
		text_color: INK,
		padding_y: 32,
		padding_x: 40,
		content: [img(placeholder("crm360-logo"), "CRM360", { width: 132, href: APP })],
	},
	body: {
		background_color: "#FFFFFF",
		text_color: "#475569",
		padding_y: 0,
		padding_x: 40,
		content: [
			img(placeholder("crm360-welcome-hero"), "Deals moving through a CRM360 pipeline", {
				radius: 16,
			}),
			p(),
			h(1, styled({ color: INK, size: 32 }, "Welcome aboard, {{contact.first_name}}!"), "center"),
			p(
				"We're so glad you're here. CRM360 keeps your contacts, deals and conversations in one place, so your team can spend less time chasing updates and more time closing.",
				"center",
			),
			button("Go to your dashboard", {
				background: BLUE,
				radius: 999,
				align: "center",
				href: `${APP}/dashboard`,
			}),
			p(),
			hr(),
			p(),
			p(styled({ color: BLUE, size: 12 }, bold("GET SET UP IN MINUTES")), "center"),
			h(2, styled({ color: INK }, "Three steps to your first win"), "center"),
			p(),
			columns(
				[
					step(
						"crm360-step-contacts",
						"Bring in your contacts",
						"Import a spreadsheet or add people one by one. Everyone lands in one tidy list.",
						"Add contacts",
						`${APP}/contacts`,
					),
					step(
						"crm360-step-pipeline",
						"Build your pipeline",
						"Set up stages that match how you sell, then drag deals along as they move.",
						"Open pipeline",
						`${APP}/pipeline`,
					),
					step(
						"crm360-step-send",
						"Send your first email",
						"Pick a template, personalise it and reach your whole list in a few clicks.",
						"Try Bulk Email",
						`${APP}/bulk-email`,
					),
				],
				{ gap: 24 },
			),
			hr(),
			p(),
			p([
				"Questions, ideas or just want a hand getting started? Reply to this email. A real person on our team reads every message and will get back to you.",
			]),
			p(["Here's to your next big deal,", br, bold(styled({ color: INK }, "The CRM360 Team"))]),
			p(),
		],
	},
	footer: {
		background_color: "#F1F7FF",
		text_color: "#64748B",
		padding_y: 28,
		padding_x: 40,
		content: [
			p(bold(styled({ color: INK }, "CRM360")), "center"),
			p(
				[
					link(APP, "Your account"),
					"  ·  ",
					link(`${APP}/settings`, "Settings"),
				],
				"center",
			),
			p(
				styled(
					{ size: 12 },
					"You're receiving this email because you created a CRM360 account.",
				),
				"center",
			),
		],
	},
});
