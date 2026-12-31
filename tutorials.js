const tocLinks = document.querySelectorAll(".toc a");
const sections = [...tocLinks]
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

function setActiveLink() {
    const offset = 120;
    let currentId = sections[0]?.id;

    sections.forEach((section) => {
        if (section.getBoundingClientRect().top - offset <= 0) {
            currentId = section.id;
        }
    });

    tocLinks.forEach((link) => {
        const isActive = link.getAttribute("href") === `#${currentId}`;
        link.classList.toggle("is-active", isActive);
    });
}

window.addEventListener("scroll", setActiveLink, { passive: true });
window.addEventListener("load", setActiveLink);
