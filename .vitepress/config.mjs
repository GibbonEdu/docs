import { defineConfig } from "vitepress";
import { generateSidebar } from "vitepress-sidebar";
import { withMermaid } from "vitepress-plugin-mermaid";
import timeline from "vitepress-markdown-timeline";

const vitepressSidebarOptions = {
    useTitleFromFileHeading: true,
    useTitleFromFrontmatter: true,
    useFolderTitleFromIndexFile: true,
    capitalizeEachWords: true,
    hyphenToSpace: true,
    collapsed: true,
    collapseDepth: 1,
    manualSortFileNameByPriority: ['welcome.md', 'get-started', 'tutorials', 'guides', 'explanation', 'reference'],
    frontmatterOrderDefaultValue: 9,
    sortMenusByFrontmatterOrder: true,
    excludeFilesByFrontmatterFieldName: 'draft',
    excludeByGlobPattern: ['README.md', 'templates/', 'templates/**', '.obsidian/**', '*.canvas', 'deploy/**', '.git/**', '.github/**'],
    includeFolderIndexFile: false,
    keepMarkdownSyntaxFromTitle: true,
    useFolderLinkFromSameNameSubFile: true,
};

// For tab display of gibbon install instructions
function InstallTabs(md) {
    md.block.ruler.before('fence', 'windows_install_tabs', (state, startLine, endLine, silent) => {
        const getLine = (line) => state.src.slice(state.bMarks[line], state.eMarks[line]);
        if (getLine(startLine).trim() !== '::: tabs') return false;
        if (silent) return true;

        const tabs = [];
        let currentTab = null;
        let depth = 1;
        let codeFence = null;
        let closingLine = -1;

        for (let line = startLine + 1; line < endLine; line += 1) {
            const text = getLine(line);
            const fenceMatch = text.match(/^ {0,3}(`{3,}|~{3,})/);

            if (fenceMatch) {
                if (!codeFence) {
                    codeFence = { character: fenceMatch[1][0], length: fenceMatch[1].length };
                } else if (
                    fenceMatch[1][0] === codeFence.character &&
                    fenceMatch[1].length >= codeFence.length
                ) {
                    codeFence = null;
                }
                continue;
            }
            if (codeFence) continue;

            const containerMatch = text.match(/^ {0,3}:::\s*(.*?)\s*$/);
            if (!containerMatch) continue;

            const container = containerMatch[1];
            if (depth === 1 && !currentTab && /^tab\s+/.test(container)) {
                currentTab = {
                    title: container.replace(/^tab\s+/, ''),
                    contentStart: line + 1,
                };
                depth += 1;
            } else if (container === '') {
                depth -= 1;
                if (depth === 1 && currentTab) {
                    currentTab.content = state.src.slice(
                        state.bMarks[currentTab.contentStart] ?? state.eMarks[line],
                        state.bMarks[line],
                    );
                    tabs.push(currentTab);
                    currentTab = null;
                } else if (depth === 0) {
                    closingLine = line;
                    break;
                }
            } else {
                depth += 1;
            }
        }

        if (closingLine < 0 || currentTab || tabs.length === 0) {
            throw new Error(`Unclosed or empty ::: tabs block starting on line ${startLine + 1}`);
        }

        const escapeHtml = (value) => value
            .replaceAll('&', '&amp;')
            .replaceAll('<', '&lt;')
            .replaceAll('>', '&gt;')
            .replaceAll('"', '&quot;')
            .replaceAll("'", '&#39;');

        const html = [
            '<div class="install-tabs">',
            ...tabs.flatMap((tab, index) => {
                const slug = tab.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                const id = `windows-install-${slug}`;
                return [
                    `<input class="install-tabs__control" type="radio" name="windows-install-method" id="${id}"${index === 0 ? ' checked' : ''}>`,
                    `<label class="install-tabs__label" for="${id}">${escapeHtml(tab.title)}</label>`,
                    `<div class="install-tabs__panel">${md.render(tab.content)}</div>`,
                ];
            }),
            '</div>',
        ].join('\n');

        const token = state.push('html_block', '', 0);
        token.content = html;
        token.map = [startLine, closingLine + 1];
        token.block = true;
        state.line = closingLine + 1;
        return true;
    });
}

// https://vitepress.dev/reference/site-config
export default withMermaid({
    base: "/",
    title: "Gibbon Documentation",
    description: "The Free, Flexible, Open Source School Software",

    outDir: "./deploy",
    assetsDir: "assets",
    cleanUrls: true,
    lastUpdated: true,
    ignoreDeadLinks: true,

    head: [["link", { rel: "icon", href: "/favicon.ico" }]],

    srcExclude: ['**/README.md', 'templates/**', '.obsidian/**', '*.canvas', 'deploy/**', '.git/**', '.github/**'],

    vite: {
        optimizeDeps: {
            include: [
                "mermaid",
                "fastdom",
                "fastdom/extensions/fastdom-promised.js",
            ],
        },
    },

    markdown: {
        config: (md) => {
            md.use(timeline);
            md.use(InstallTabs);
        },
    },

    themeConfig: {
        // https://vitepress.dev/reference/default-theme-config
        siteTitle: "Gibbon Docs",
        logo: "/gibbon-purple.svg",
        outline: false,

        nav: [
            {
                text: "Docs",
                activeMatch: '/get-started',
                items: [
                    { text: "Welcome", link: "/get-started/welcome" },
                    {
                        text: "New Users",
                        items: [
                            { text: "System Requirements", link: "/reference/system-requirements" },
                            { text: "Installing Gibbon", link: "/guides/install/installing-gibbon" },
                            { text: "Get Started", link: "/get-started/next-steps" },

                        ],
                    },
                    {
                        text: "Existing Users",
                        items: [
                            { text: "The Gibbon Lifecycle", link: "/guides/administration/gibbon-lifecycle" },
                            { text: "Updating Gibbon", link: "/guides/administration/updating-gibbon" },
                            { text: "Managing Modules", link: "/guides/administration/modules" },
                        ],
                    },
                ],
            },

            {
                text: "Devs",
                activeMatch: '/development',
                items: [
                    { text: "Contributing", link: "/guides/development/contributing" },
                    { text: "Gibbon Road Map", link: "/explanation/development/gibbon-road-map" },
                    {
                        text: "Getting Started",
                        items: [

                            { text: "Developer Workflow", link: "/guides/development/developer-workflow" },
                            { text: "Coding Standards", link: "/reference/coding-standards" },
                            { text: "Module Development", link: "/explanation/development/module-development" },
                            { text: "Core Development", link: "/explanation/development/core-development" },
                        ],
                    },
                    {
                        text: "Core Concepts",
                        items: [

                            { text: "Build Process", link: "/explanation/development/core-concepts/build-process" },
                            { text: "Database Changes", link: "/explanation/development/core-concepts/database-changes" },
                        ],
                    },

                ],
            },

            {
                text: "Support",
                items: [
                    { text: "Forums", link: "https://ask.gibbonedu.org" },
                    { text: "Expert Support", link: "https://gibbonedu.com/" },
                    { text: "Gibbon Partners", link: "https://gibbonedu.com" },
                    { text: "Certification", link: "https://gibbonedu.com/certification.php" },
                    { text: "Open Source Guide", link: "https://ask.gibbonedu.org/t/guide-to-going-open/8063" },
                    { text: "Support Page", link: "https://gibbonedu.org/support" },
                ],
            },
            {
                text: "v30.0.00",
                items: [
                    { text: "Download", link: "https://gibbonedu.org/download" },
                    {
                        text: "Changelog",
                        link: "https://github.com/GibbonEdu/core/blob/main/CHANGELOG.txt",
                    },
                    {
                        text: "Contributing",
                        link: "https://github.com/GibbonEdu/core/blob/main/.github/CONTRIBUTING.md",
                    },
                    { text: "Source Code", link: "https://github.com/GibbonEdu/core" },
                ],
            },
        ],

        sidebar: generateSidebar(vitepressSidebarOptions),

        search: {
            provider: "local",
        },

        editLink: {
            pattern: "https://github.com/GibbonEdu/docs/edit/main/:path",
        },

        socialLinks: [
            { icon: "github", link: "https://github.com/GibbonEdu/core" },
        ],

        footer: {
            message:
                "Caught a mistake or want to improve the documentation? You are welcome to contribute! Look for the edit link on each page.<br/><br/>",
            copyright:
                `Copyright © 2010-${new Date().getFullYear()} <a href='https://gibbonedu.org/'>Gibbon Foundation</a> | Gibbon™ of Gibbon Education Ltd. (Hong Kong)<br/>Founded by Ross Parker at ICHK Secondary | Built by Ross Parker, Sandra Kuipers and the Gibbon community`,
        },
    },

    sitemap: {
        hostname: 'https://docs.gibbonedu.org',
    },

    mermaid: {
        // refer https://mermaid.js.org/config/setup/modules/mermaidAPI.html#mermaidapi-configuration-defaults for options
    },
    // optionally set additional config for plugin itself with MermaidPluginConfig
    mermaidPlugin: {
        // class: "mermaid my-class", // set additional css classes for parent container 
    },

    // rewrites: {
    //     'administrators/get-started/installing-gibbon/:file': 'administrators/installing-gibbon/:file'
    // }
});
