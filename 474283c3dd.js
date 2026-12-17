
    const photo = (id, width = 900, height = 1200) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${width}&h=${height}`;
    const people = [
      { name: "Sam Brown", avatar: "https://randomuser.me/api/portraits/men/32.jpg", image: photo(24536405, 700, 1100) },
      { name: "Laura Fisher", avatar: "https://randomuser.me/api/portraits/women/68.jpg", image: photo(5193751, 700, 1100) },
      { name: "Diego Voss", avatar: "https://randomuser.me/api/portraits/men/15.jpg", image: photo(10825314, 700, 1100) },
      { name: "Roger Miller", avatar: "https://randomuser.me/api/portraits/men/12.jpg", image: photo(4599300, 700, 1100) }
    ];
    const stories = [...people];
    const storyStrip = document.getElementById("storiesStrip");
    const modalBackdrop = document.getElementById("modalBackdrop");
    const modalContent = document.getElementById("modalContent");
    const storyViewer = document.getElementById("storyViewer");
    const toast = document.getElementById("toast");
    const toastText = document.getElementById("toastText");
    let toastTimer;
    let activeStory = 0;
    let storyTimer;
    let pendingPostImage = "";
    let pendingStoryImage = "";
    let currentProfileName = "Alexandra Borke";
    let currentProfileBio = "Always looking for the next great view. Sharing moments and places worth remembering.";

    const svgIcon = (name, className = "icon") => {
      const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", className);
      svg.setAttribute("aria-hidden", "true");
      const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
      use.setAttribute("href", `#i-${name}`);
      svg.appendChild(use);
      return svg;
    };

    function showToast(message) {
      toastText.textContent = message;
      toast.classList.add("is-visible");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2800);
    }

    function renderStories() {
      storyStrip.replaceChildren();
      const add = document.createElement("button");
      add.type = "button";
      add.className = "story-card story-add";
      add.style.animationDelay = "0ms";
      add.setAttribute("aria-label", "Add a story");
      add.innerHTML = `<img class="story-image" src="${photo(33307487, 650, 900)}" alt=""><span class="story-add-icon"><svg class="icon"><use href="#i-plus"></use></svg></span><span class="story-name">Add Story</span>`;
      add.addEventListener("click", openStoryForm);
      storyStrip.appendChild(add);

      stories.forEach((story, index) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "story-card";
        card.dataset.storyIndex = String(index);
        card.style.animationDelay = `${(index + 1) * 55}ms`;
        card.setAttribute("aria-label", `View ${story.name}'s story`);
        const image = document.createElement("img");
        image.className = "story-image";
        image.src = story.image;
        image.alt = "";
        const avatar = document.createElement("img");
        avatar.className = "story-avatar";
        avatar.src = story.avatar;
        avatar.alt = "";
        const label = document.createElement("span");
        label.className = "story-name";
        label.textContent = story.name;
        card.append(image, avatar, label);
        storyStrip.appendChild(card);
      });
    }

    function openStory(index) {
      if (!stories.length) return;
      activeStory = (index + stories.length) % stories.length;
      const item = stories[activeStory];
      document.getElementById("storyViewerImage").src = item.image;
      document.getElementById("storyViewerImage").alt = `${item.name}'s story`;
      document.getElementById("storyViewerAvatar").src = item.avatar;
      document.getElementById("storyViewerName").textContent = item.name;
      storyViewer.hidden = false;
      const progress = document.getElementById("storyProgress");
      progress.style.animation = "none";
      void progress.offsetWidth;
      progress.style.animation = "story-progress 8s linear forwards";
      clearTimeout(storyTimer);
      storyTimer = setTimeout(() => {
        if (activeStory + 1 < stories.length) openStory(activeStory + 1);
        else closeStory();
      }, 8000);
    }

    function closeStory() {
      storyViewer.hidden = true;
      clearTimeout(storyTimer);
    }

    function closeModal() {
      modalBackdrop.hidden = true;
      modalContent.replaceChildren();
      pendingPostImage = "";
      pendingStoryImage = "";
    }

    function modalShell(title, body) {
      modalContent.innerHTML = `<header class="modal-head"><h2 class="modal-title" id="modalTitle">${title}</h2><button class="modal-close" type="button" data-close-modal aria-label="Close"><svg class="icon"><use href="#i-close"></use></svg></button></header><div class="modal-body">${body}</div>`;
      modalBackdrop.hidden = false;
      const focusable = modalContent.querySelector("input:not([type=file]), textarea, button.primary-button");
      if (focusable) setTimeout(() => focusable.focus(), 30);
    }

    function openCreateForm() {
      modalShell("Create a post", `
        <form class="modal-form" id="createPostForm">
          <textarea class="modal-textarea" id="modalPostText" placeholder="What's on your mind, Alexandra?" aria-label="Post text"></textarea>
          <img class="image-preview" id="postImagePreview" alt="Selected photo preview" hidden>
          <p class="modal-error" id="postFormError"></p>
          <div class="modal-toolbar">
            <label class="upload-control"><svg class="icon"><use href="#i-photo"></use></svg>Add a photo<input id="postPhotoInput" type="file" accept="image/*"></label>
            <button class="primary-button" type="submit"><svg class="icon"><use href="#i-send"></use></svg>Share post</button>
          </div>
        </form>`);
    }

    function openStoryForm() {
      modalShell("Create your story", `
        <form class="modal-form" id="storyForm">
          <label class="story-upload-box" id="storyUploadBox" for="storyPhotoInput">
            <span class="story-upload-prompt" id="storyUploadPrompt"><svg class="icon"><use href="#i-photo"></use></svg>Choose a photo for your story</span>
            <img id="storyImagePreview" alt="Story preview" hidden>
          </label>
          <input id="storyPhotoInput" type="file" accept="image/*" hidden>
          <input class="modal-input" id="storyCaption" type="text" maxlength="80" placeholder="Add a short caption (optional)">
          <p class="modal-error" id="storyFormError"></p>
          <div class="modal-toolbar"><span class="modal-help">Your story will be visible to your contacts.</span><button class="primary-button" type="submit">Share story</button></div>
        </form>`);
    }

    function openProfileModal(editing = false) {
      if (editing) {
        modalShell("Edit profile", `
          <form class="modal-form" id="profileEditForm">
            <label class="modal-help" for="profileNameInput">Display name</label>
            <input class="modal-input" id="profileNameInput" value="${escapeHtml(currentProfileName)}" maxlength="45">
            <label class="modal-help" for="profileBioInput">About you</label>
            <textarea class="modal-textarea" id="profileBioInput" style="min-height:90px" maxlength="160">${escapeHtml(currentProfileBio)}</textarea>
            <p class="modal-error" id="profileError"></p>
            <div class="modal-toolbar"><span></span><button class="primary-button" type="submit">Save changes</button></div>
          </form>`);
        return;
      }
      modalShell("Your profile", `
        <div class="profile-modal-head"><img src="https://randomuser.me/api/portraits/women/44.jpg" alt="${escapeHtml(currentProfileName)}"><div><strong id="profileModalName">${escapeHtml(currentProfileName)}</strong><span>@alexsunshine</span></div></div>
        <p class="profile-bio" id="profileModalBio">${escapeHtml(currentProfileBio)}</p>
        <button class="primary-button" type="button" id="editProfileButton"><svg class="icon"><use href="#i-edit"></use></svg>Edit profile</button>`);
    }

    function openPeopleModal() {
      modalShell("Contacts", `<div class="modal-people-list" id="modalPeopleList"></div>`);
      const list = document.getElementById("modalPeopleList");
      document.querySelectorAll(".contact-row").forEach(row => {
        const item = document.createElement("div");
        item.className = "modal-person";
        const image = document.createElement("img");
        image.className = "avatar avatar-sm";
        image.src = row.querySelector("img").src;
        image.alt = "";
        const name = document.createElement("span");
        name.className = "modal-person-name";
        name.textContent = row.dataset.contactName;
        const button = document.createElement("button");
        button.className = "modal-message-button";
        button.type = "button";
        button.dataset.modalContact = row.dataset.contactName;
        button.dataset.modalAvatar = image.src;
        button.append(svgIcon("message", "icon"), document.createTextNode("Message"));
        item.append(image, name, button);
        list.appendChild(item);
      });
    }

    function openSettingsModal() {
      modalShell("Settings", `
        <form id="settingsForm">
          <label class="setting-row"><span>Friend activity<small>Updates from people you follow</small></span><input type="checkbox" checked></label>
          <label class="setting-row"><span>Story notifications<small>When a contact shares a new story</small></span><input type="checkbox" checked></label>
          <label class="setting-row"><span>Quiet mode<small>Pause non-essential notifications</small></span><input type="checkbox"></label>
          <div class="modal-toolbar" style="padding-top:16px"><span></span><button class="primary-button" type="submit">Save settings</button></div>
        </form>`);
    }

    function openChatModal(name, avatarUrl) {
      const safeName = escapeHtml(name);
      const safeAvatar = escapeHtml(avatarUrl || "https://randomuser.me/api/portraits/women/28.jpg");
      modalShell(`<span style="display:flex;align-items:center;gap:9px"><img src="${safeAvatar}" alt="" style="width:27px;height:27px;border-radius:8px;object-fit:cover">${safeName}</span>`, `
        <div class="chat-thread" id="chatThread"><div class="chat-message">Hi Alexandra, hope you're having a lovely day.</div></div>
        <form class="chat-compose" id="chatForm"><input id="chatMessageInput" type="text" placeholder="Write a message..." aria-label="Write a message"><button type="submit" aria-label="Send message"><svg class="icon"><use href="#i-send"></use></svg></button></form>`);
    }

    function openImageModal(src, alt) {
      const safeSrc = escapeHtml(src);
      const safeAlt = escapeHtml(alt || "Photo");
      modalShell("Photo", `<img src="${safeSrc}" alt="${safeAlt}" style="display:block;width:100%;max-height:70vh;object-fit:contain;border-radius:10px;background:#f3f5f8">`);
    }

    function escapeHtml(value) {
      return String(value).replace(/[&<>"']/g, character => ({ "&": "&#38;", "<": "&#60;", ">": "&#62;", '"': "&#34;", "'": "&#39;" })[character]);
    }

    function createPostCard({ author = "Alexandra Borke", avatar = "https://randomuser.me/api/portraits/women/44.jpg", text = "", images = [], time = "just now" }) {
      const article = document.createElement("article");
      article.className = "post-card new-post";
      article.dataset.searchable = `${author} ${text}`.toLowerCase();

      const head = document.createElement("header");
      head.className = "post-head";
      const avatarImage = document.createElement("img");
      avatarImage.className = "avatar";
      avatarImage.src = avatar;
      avatarImage.alt = author;
      const authorBlock = document.createElement("div");
      authorBlock.className = "post-author";
      const authorName = document.createElement("strong");
      authorName.textContent = author;
      const timeLabel = document.createElement("span");
      timeLabel.textContent = time;
      authorBlock.append(authorName, timeLabel);
      const more = document.createElement("button");
      more.className = "icon-button";
      more.type = "button";
      more.dataset.postAction = "menu";
      more.setAttribute("aria-label", "More post options");
      more.appendChild(svgIcon("ellipsis"));
      const menu = document.createElement("div");
      menu.className = "post-menu";
      menu.hidden = true;
      menu.innerHTML = `<button class="menu-action" type="button" data-post-menu-action="save"><svg class="icon"><use href="#i-bookmark"></use></svg>Save post</button><button class="menu-action" type="button" data-post-menu-action="hide"><svg class="icon"><use href="#i-close"></use></svg>Hide post</button>`;
      head.append(avatarImage, authorBlock, more, menu);
      article.appendChild(head);

      if (text) {
        const copy = document.createElement("p");
        copy.className = "post-copy";
        copy.textContent = text;
        article.appendChild(copy);
      }
      if (images.length) {
        const gallery = document.createElement("div");
        gallery.className = "gallery-grid";
        gallery.setAttribute("aria-label", "Post photos");
        images.slice(0, 3).forEach((src, index) => {
          const item = document.createElement("button");
          item.type = "button";
          item.className = "gallery-item";
          item.dataset.imageView = src;
          item.setAttribute("aria-label", `View post photo ${index + 1}`);
          const image = document.createElement("img");
          image.src = src;
          image.alt = "Shared photo";
          item.appendChild(image);
          gallery.appendChild(item);
        });
        article.appendChild(gallery);
      }

      const feedback = document.createElement("div");
      feedback.className = "post-feedback";
      feedback.innerHTML = `<button class="reaction-summary" type="button" data-post-action="like"><span class="reaction-icon"><svg class="icon"><use href="#i-heart"></use></svg></span><span class="like-total">0</span></button><button class="comment-summary" type="button" data-post-action="comments" data-comment-count="0">0 comments</button>`;
      article.appendChild(feedback);
      const actions = document.createElement("div");
      actions.className = "post-actions";
      actions.innerHTML = `<button class="post-action" type="button" data-post-action="like"><svg class="icon"><use href="#i-heart"></use></svg><span>Like</span></button><button class="post-action" type="button" data-post-action="comments"><svg class="icon"><use href="#i-message"></use></svg><span>Comment</span></button><button class="post-action" type="button" data-post-action="share"><svg class="icon"><use href="#i-link"></use></svg><span>Share</span></button>`;
      article.appendChild(actions);
      const comments = document.createElement("div");
      comments.className = "comment-panel";
      comments.hidden = true;
      comments.innerHTML = `<div class="comment-list"></div><form class="comment-form"><img class="avatar avatar-xs avatar-round" src="https://randomuser.me/api/portraits/women/44.jpg" alt=""><input type="text" placeholder="Write a comment..." aria-label="Write a comment"><button type="submit" aria-label="Send comment"><svg class="icon"><use href="#i-send"></use></svg></button></form>`;
      article.appendChild(comments);
      return article;
    }

    function submitPost(text, imageUrl = "") {
      const cleanText = text.trim();
      if (!cleanText && !imageUrl) return false;
      const image = imageUrl || "";
      const article = createPostCard({ text: cleanText, images: image ? [image] : [] });
      document.getElementById("feedContent").prepend(article);
      document.getElementById("feedScroll").scrollTo({ top: 0, behavior: "smooth" });
      article.classList.add("new-post");
      updateSearch();
      showToast("Your post has been shared");
      return true;
    }

    function dismissRequest(row, accepted) {
      if (!row || row.classList.contains("is-removing")) return;
      const name = row.dataset.requestName;
      row.classList.add("is-removing");
      setTimeout(() => {
        row.remove();
        const remaining = document.querySelectorAll(".request-row").length;
        document.getElementById("requestBadge").textContent = String(remaining);
        document.getElementById("requestBadge").hidden = remaining === 0;
        document.getElementById("requestEmpty").hidden = remaining !== 0;
      }, 230);
      showToast(accepted ? `You and ${name} are now connected` : `Request from ${name} declined`);
    }

    function updateSearch() {
      const query = document.getElementById("globalSearch").value.trim().toLowerCase();
      const resultBox = document.getElementById("searchResults");
      const clearButton = document.getElementById("clearSearch");
      const contactRows = [...document.querySelectorAll(".contact-row")];
      const posts = [...document.querySelectorAll(".post-card")];
      clearButton.hidden = !query;

      contactRows.forEach(row => {
        const matches = !query || row.dataset.contactName.toLowerCase().includes(query);
        row.hidden = !matches;
      });
      const visibleContacts = contactRows.filter(row => !row.hidden).length;
      document.getElementById("contactsEmpty").hidden = !query || visibleContacts > 0;

      posts.forEach(post => {
        const haystack = (post.dataset.searchable || post.textContent).toLowerCase();
        post.hidden = Boolean(query) && !haystack.includes(query);
      });
      const visiblePosts = posts.filter(post => !post.hidden).length;
      document.getElementById("searchEmpty").hidden = !query || visiblePosts > 0 || visibleContacts > 0;

      if (!query) {
        resultBox.hidden = true;
        resultBox.replaceChildren();
        return;
      }
      resultBox.hidden = false;
      const matches = contactRows.filter(row => row.dataset.contactName.toLowerCase().includes(query)).slice(0, 4);
      resultBox.innerHTML = `<div class="search-results-title">People</div>`;
      if (!matches.length) {
        const empty = document.createElement("div");
        empty.className = "search-empty";
        empty.textContent = visiblePosts ? "No people found. Matching posts are shown below." : "No matches found.";
        resultBox.appendChild(empty);
      } else {
        matches.forEach(row => {
          const button = document.createElement("button");
          button.className = "search-result";
          button.type = "button";
          button.dataset.searchContact = row.dataset.contactName;
          const img = row.querySelector("img");
          const avatar = document.createElement("img");
          avatar.className = "avatar avatar-xs";
          avatar.src = img.src;
          avatar.alt = "";
          const copy = document.createElement("span");
          copy.className = "search-result-copy";
          const name = document.createElement("strong");
          name.textContent = row.dataset.contactName;
          const type = document.createElement("span");
          type.textContent = "Contact";
          copy.append(name, type);
          button.append(avatar, copy);
          resultBox.appendChild(button);
        });
      }
    }

    function setActiveNav(button) {
      document.querySelectorAll("[data-nav]").forEach(item => item.classList.toggle("is-active", item === button));
    }

    renderStories();

    document.getElementById("createPostButton").addEventListener("click", openCreateForm);
    document.getElementById("profileShortcut").addEventListener("click", () => openProfileModal());
    document.querySelector(".brand-area").addEventListener("click", event => {
      event.preventDefault();
      document.getElementById("feedScroll").scrollTo({ top: 0, behavior: "smooth" });
      document.querySelector('[data-nav="news"]').click();
    });
    document.getElementById("inlineComposer").addEventListener("submit", event => {
      event.preventDefault();
      const input = document.getElementById("inlinePostText");
      if (!submitPost(input.value)) {
        input.focus();
        showToast("Write something before sharing your post");
        return;
      }
      input.value = "";
    });

    document.querySelectorAll("[data-nav]").forEach(button => {
      button.addEventListener("click", () => {
        const view = button.dataset.nav;
        setActiveNav(button);
        if (view === "settings") return openSettingsModal();
        if (view === "profile") return openProfileModal();
        if (view === "people") {
          if (window.matchMedia("(max-width: 700px)").matches) {
            openPeopleModal();
          } else {
            document.querySelector(".right-sidebar").scrollTo({ top: document.querySelector(".right-sidebar").scrollHeight, behavior: "smooth" });
            showToast("Your contacts are ready to browse");
          }
          return;
        }
        document.getElementById("feedScroll").scrollTo({ top: 0, behavior: "smooth" });
        if (view === "photos") showToast("Showing photo stories and posts");
        else if (view === "home") showToast("You're back at the top of your feed");
        else showToast("News Feed selected");
      });
    });

    document.getElementById("accountButton").addEventListener("click", event => {
      event.stopPropagation();
      const menu = document.getElementById("accountMenu");
      menu.hidden = !menu.hidden;
      event.currentTarget.setAttribute("aria-expanded", String(!menu.hidden));
    });
    document.addEventListener("click", event => {
      const accountMenu = document.getElementById("accountMenu");
      if (!event.target.closest(".account-wrap")) {
        accountMenu.hidden = true;
        document.getElementById("accountButton").setAttribute("aria-expanded", "false");
      }
      if (!event.target.closest(".search-wrap")) document.getElementById("searchResults").hidden = true;
      if (!event.target.closest(".contact-row")) document.querySelectorAll(".contact-menu").forEach(menu => menu.hidden = true);
      if (!event.target.closest(".post-head")) document.querySelectorAll(".post-menu").forEach(menu => menu.hidden = true);
    });

    document.getElementById("accountMenu").addEventListener("click", event => {
      const action = event.target.closest("[data-account-action]")?.dataset.accountAction;
      if (!action) return;
      document.getElementById("accountMenu").hidden = true;
      if (action === "profile") openProfileModal();
      else if (action === "settings") openSettingsModal();
      else showToast("You are still signed in to Jexchat");
    });

    document.getElementById("globalSearch").addEventListener("input", updateSearch);
    document.getElementById("globalSearch").addEventListener("focus", () => {
      if (document.getElementById("globalSearch").value.trim()) document.getElementById("searchResults").hidden = false;
    });
    document.getElementById("globalSearch").addEventListener("keydown", event => {
      if (event.key === "Enter") {
        event.preventDefault();
        document.getElementById("searchResults").hidden = true;
        document.getElementById("feedScroll").scrollTo({ top: 0, behavior: "smooth" });
        showToast("Search results updated");
      }
    });
    document.getElementById("clearSearch").addEventListener("click", () => {
      const input = document.getElementById("globalSearch");
      input.value = "";
      updateSearch();
      input.focus();
    });

    document.getElementById("searchResults").addEventListener("click", event => {
      const result = event.target.closest("[data-search-contact]");
      if (!result) return;
      const name = result.dataset.searchContact;
      const row = [...document.querySelectorAll(".contact-row")].find(item => item.dataset.contactName === name);
      const avatar = row?.querySelector("img")?.src;
      document.getElementById("globalSearch").value = "";
      updateSearch();
      openChatModal(name, avatar);
    });

    storyStrip.addEventListener("click", event => {
      const card = event.target.closest("[data-story-index]");
      if (card) openStory(Number(card.dataset.storyIndex));
    });
    document.getElementById("storyClose").addEventListener("click", closeStory);
    document.getElementById("storyPrev").addEventListener("click", () => openStory(activeStory - 1));
    document.getElementById("storyNext").addEventListener("click", () => openStory(activeStory + 1));
    storyViewer.addEventListener("click", event => { if (event.target === storyViewer) closeStory(); });

    document.getElementById("acceptInvite").addEventListener("click", () => {
      document.getElementById("invitePanel").classList.add("is-dismissed");
      showToast("Invitation accepted");
    });
    document.getElementById("dismissInvite").addEventListener("click", () => {
      document.getElementById("invitePanel").classList.add("is-dismissed");
      showToast("Invitation dismissed");
    });

    document.getElementById("requestList").addEventListener("click", event => {
      const button = event.target.closest("[data-request-action]");
      if (!button) return;
      dismissRequest(button.closest(".request-row"), button.dataset.requestAction === "accept");
    });

    document.getElementById("contactsList").addEventListener("click", event => {
      const more = event.target.closest("[data-contact-more]");
      if (more) {
        const menu = more.parentElement.querySelector(".contact-menu");
        document.querySelectorAll(".contact-menu").forEach(item => { if (item !== menu) item.hidden = true; });
        menu.hidden = !menu.hidden;
        return;
      }
      const menuAction = event.target.closest("[data-contact-action]");
      if (menuAction) {
        const row = menuAction.closest(".contact-row");
        const name = row.dataset.contactName;
        const avatar = row.querySelector("img").src;
        if (menuAction.dataset.contactAction === "message") {
          row.querySelector(".contact-menu").hidden = true;
          openChatModal(name, avatar);
        }
        else {
          row.remove();
          const badge = document.getElementById("contactBadge");
          badge.textContent = String(Math.max(0, Number(badge.textContent) - 1));
          updateSearch();
          showToast(`${name} removed from contacts`);
        }
        return;
      }
      if (event.target.closest("[data-contact-open]")) {
        const row = event.target.closest(".contact-row");
        openChatModal(row.dataset.contactName, row.querySelector("img").src);
      }
    });

    document.getElementById("feedContent").addEventListener("click", async event => {
      const imageButton = event.target.closest("[data-image-view]");
      if (imageButton) return openImageModal(imageButton.dataset.imageView, imageButton.querySelector("img")?.alt || "Photo");
      const actionButton = event.target.closest("[data-post-action]");
      if (actionButton) {
        const post = actionButton.closest(".post-card");
        const action = actionButton.dataset.postAction;
        if (action === "like") {
          const likeButtons = post.querySelectorAll('[data-post-action="like"]');
          const nowLiked = !post.classList.contains("is-liked");
          post.classList.toggle("is-liked", nowLiked);
          likeButtons.forEach(button => button.classList.toggle("is-liked", nowLiked));
          const counter = post.querySelector(".like-total");
          const count = Number(counter.textContent) || 0;
          counter.textContent = String(Math.max(0, count + (nowLiked ? 1 : -1)));
          return;
        }
        if (action === "comments") {
          const panel = post.querySelector(".comment-panel");
          panel.hidden = !panel.hidden;
          if (!panel.hidden) panel.querySelector("input")?.focus();
          return;
        }
        if (action === "share") {
          try {
            if (!navigator.clipboard?.writeText) return showToast("Post link is ready to share");
            await navigator.clipboard.writeText(window.location.href);
            showToast("Post link copied");
          } catch { showToast("Post link is ready to share"); }
          return;
        }
        if (action === "menu") {
          const menu = actionButton.parentElement.querySelector(".post-menu");
          menu.hidden = !menu.hidden;
          actionButton.setAttribute("aria-expanded", String(!menu.hidden));
          return;
        }
      }
      const menuAction = event.target.closest("[data-post-menu-action]");
      if (menuAction) {
        const post = menuAction.closest(".post-card");
        const action = menuAction.dataset.postMenuAction;
        if (action === "hide") {
          post.remove();
          updateSearch();
          showToast("Post hidden from your feed");
        } else {
          menuAction.innerHTML = `<svg class="icon"><use href="#i-check"></use></svg>Post saved`;
          menuAction.closest(".post-menu").hidden = true;
          showToast("Post saved to your collection");
          setTimeout(() => { if (menuAction.isConnected) menuAction.innerHTML = `<svg class="icon"><use href="#i-bookmark"></use></svg>Save post`; }, 1400);
        }
        return;
      }
    });

    document.getElementById("feedContent").addEventListener("submit", event => {
      if (!event.target.matches(".comment-form")) return;
      event.preventDefault();
      const input = event.target.querySelector("input");
      const message = input.value.trim();
      if (!message) return;
      const bubble = document.createElement("div");
      bubble.className = "comment-bubble";
      const avatar = document.createElement("img");
      avatar.className = "avatar avatar-xs avatar-round";
      avatar.src = "https://randomuser.me/api/portraits/women/44.jpg";
      avatar.alt = "";
      const text = document.createElement("span");
      const strong = document.createElement("strong");
      strong.textContent = "Alexandra Borke";
      text.append(strong, document.createTextNode(` ${message}`));
      bubble.append(avatar, text);
      event.target.closest(".comment-panel").querySelector(".comment-list").appendChild(bubble);
      const summary = event.target.closest(".post-card").querySelector(".comment-summary");
      const count = Number(summary.dataset.commentCount || 0) + 1;
      summary.dataset.commentCount = String(count);
      summary.textContent = `${count} comments`;
      input.value = "";
      showToast("Comment added");
    });

    modalBackdrop.addEventListener("click", event => { if (event.target === modalBackdrop) closeModal(); });
    modalContent.addEventListener("click", event => {
      if (event.target.closest("[data-close-modal]")) closeModal();
      if (event.target.closest("#editProfileButton")) openProfileModal(true);
      const contactButton = event.target.closest("[data-modal-contact]");
      if (contactButton) openChatModal(contactButton.dataset.modalContact, contactButton.dataset.modalAvatar);
    });
    modalContent.addEventListener("change", event => {
      if (event.target.id === "postPhotoInput" && event.target.files[0]) {
        pendingPostImage = URL.createObjectURL(event.target.files[0]);
        const preview = document.getElementById("postImagePreview");
        preview.src = pendingPostImage;
        preview.hidden = false;
      }
      if (event.target.id === "storyPhotoInput" && event.target.files[0]) {
        pendingStoryImage = URL.createObjectURL(event.target.files[0]);
        const preview = document.getElementById("storyImagePreview");
        preview.src = pendingStoryImage;
        preview.hidden = false;
        document.getElementById("storyUploadPrompt").hidden = true;
        document.getElementById("storyUploadBox").classList.add("has-image");
      }
    });
    modalContent.addEventListener("submit", event => {
      if (event.target.id === "createPostForm") {
        event.preventDefault();
        const text = document.getElementById("modalPostText").value;
        if (!submitPost(text, pendingPostImage)) {
          document.getElementById("postFormError").textContent = "Add a message or photo before sharing.";
          return;
        }
        closeModal();
      }
      if (event.target.id === "storyForm") {
        event.preventDefault();
        const caption = document.getElementById("storyCaption").value.trim();
        const image = pendingStoryImage || photo(24536405, 700, 1100);
        stories.unshift({ name: caption ? `Alexandra - ${caption}` : "Alexandra Borke", avatar: "https://randomuser.me/api/portraits/women/44.jpg", image });
        renderStories();
        closeModal();
        showToast("Your story is now live");
      }
      if (event.target.id === "profileEditForm") {
        event.preventDefault();
        const name = document.getElementById("profileNameInput").value.trim();
        if (!name) {
          document.getElementById("profileError").textContent = "Please add a display name.";
          return;
        }
        currentProfileName = name;
        currentProfileBio = document.getElementById("profileBioInput").value.trim();
        document.querySelector(".profile-copy strong").textContent = name;
        document.querySelector(".account-menu-heading strong").textContent = name;
        openProfileModal();
        showToast("Profile updated");
      }
      if (event.target.id === "settingsForm") {
        event.preventDefault();
        closeModal();
        showToast("Your settings have been saved");
      }
      if (event.target.id === "chatForm") {
        event.preventDefault();
        const input = document.getElementById("chatMessageInput");
        const message = input.value.trim();
        if (!message) return;
        const bubble = document.createElement("div");
        bubble.className = "chat-message mine";
        bubble.textContent = message;
        document.getElementById("chatThread").appendChild(bubble);
        input.value = "";
        document.getElementById("chatThread").scrollTop = document.getElementById("chatThread").scrollHeight;
      }
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        if (!modalBackdrop.hidden) closeModal();
        if (!storyViewer.hidden) closeStory();
        document.getElementById("accountMenu").hidden = true;
        document.getElementById("searchResults").hidden = true;
      }
      if (storyViewer.hidden && event.key === "ArrowRight") {
        if (!modalBackdrop.hidden) return;
      } else if (!storyViewer.hidden && event.key === "ArrowRight") openStory(activeStory + 1);
      else if (!storyViewer.hidden && event.key === "ArrowLeft") openStory(activeStory - 1);
    });
  