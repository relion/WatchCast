/* Categories - Tree Menue */
/* by Ofek.M 8/2019 */

var cat_json;
var reset = true;
var cat_json_cookie_name = "cat_json";
var cat_json_str = _getCookie(cat_json_cookie_name);
if (cat_json_str != "" && !reset) {
  cat_json = JSON.parse(cat_json_str);
} else {
  cat_json = [
    "f0",
    "f1",
    {
      dname: "d1",
      content: ["f11", "f12", { dname: "d2", content: ["f21", "f22"] }],
    },
    "f2",
    "f3",
  ];
}

//
var enable_edit = true;
var enable_multiple_selection = false;
var cat_root_ul = create_tree_menue(cat_json);

function create_tree_menue(json) {
  // var json = JSON.parse(cat_json_str);
  var cat_root_ul = document.createElement("ul");
  cat_root_ul.style.display = "block"; // cat_root_ul.setAttribute("style", "display: block");
  cat_root_ul.setAttribute("class", "cms-category-tree");
  do_cat_helper(json, cat_root_ul, cat_root_ul);
  var carets = cat_root_ul.getElementsByClassName("cms-category-tree__caret");
  for (var i = 0; i < carets.length; i++) {
    var caret = carets[i];
    caret.onclick = function () {
      this.parentElement
        .querySelector(".cms-category-tree__children")
        .classList.toggle("cms-category-tree__children--open");
      this.classList.toggle("cms-category-tree__caret--expanded");
    };
  }
  return cat_root_ul;
}

function do_cat_helper(json, ul) {
  for (var i = 0; i < json.length; i++) {
    var jsonNode = json[i];
    var node = document.createElement("li");
    if (typeof jsonNode == "string") {
      // Leaf (File)
      addFileNode(node, jsonNode);
      ul.appendChild(node);
      addEditButtons(node);
    } else {
      // Folder (Directory)
      node.setAttribute("class", "cms-category-tree__folder");
      var caret = document.createElement("span");
      caret.setAttribute("class", "cms-category-tree__caret");
      caret.appendChild(document.createTextNode(jsonNode.dname));
      node.appendChild(caret);
      ul.appendChild(node);
      addEditButtons(node);
      var innerUl = document.createElement("ul");
      innerUl.setAttribute("class", "cms-category-tree__children");
      node.appendChild(innerUl);
      do_cat_helper(jsonNode.content, innerUl);
    }
  }

  function addEditButtons(node) {
    var editBtnClass = "cms-category-tree__rename";
    var deleteBtnClass = "cms-icon-btn cms-video__icon-btn--delete";
    var deleteBtn = document.createElement("span");
    var editBtn = document.createElement("span");
    deleteBtn.setAttribute("class", deleteBtnClass);
    editBtn.setAttribute("class", editBtnClass);
    deleteBtn.node = node;
    deleteBtn.editBtn = editBtn;
    editBtn.node = node;
    node.appendChild(deleteBtn);
    node.appendChild(editBtn);
    deleteBtn.onclick = function () {
      if (typeof cmsConfirmBeforeDelete === "function") {
        if (!cmsConfirmBeforeDelete("this category item")) return;
      } else if (!window.confirm("Are you sure you want to delete this category item?")) {
        return;
      }
      node.remove();
      this.editBtn.remove();
      this.remove();
      cat_to_json(cat_root_ul);
    };

    editBtn.onclick = function () {
      var editInput = document.createElement("input");
      editInput.value = editBtn.node.innerText;
      editInput.editBtn = editBtn;
      editInput.setAttribute("type", "text");
      editBtn.setAttribute("class", "");
      editBtn.appendChild(editInput);
      editInput.focus();
      editInput.onkeydown = function (e) {
        // Enter is pressed
        if (e.keyCode == 13) {
          if (this.editBtn.node.classList.contains("cms-category-tree__file")) {
            this.editBtn.node.getElementsByClassName(
              "cms-category-tree__file-label"
            )[0].innerHTML = editInput.value;
          } else {
            this.editBtn.node.firstChild.innerHTML = editInput.value;
          }
          this.blur();
        }
        // Esc is pressed
        if (e.keyCode == 27) {
          this.blur();
        }
      };
      editInput.onblur = function () {
        this.editBtn.setAttribute("class", editBtnClass);
        cat_to_json(cat_root_ul);
        this.remove();
      };
    };
  }

  function addFileNode(node, jsonNode) {
    nodeWraperElement = document.createElement("span");
    nodeWraperElement.setAttribute("class", "cms-category-tree__file-label");
    nodeWraperElement.appendChild(document.createTextNode(jsonNode));
    node.appendChild(nodeWraperElement);
    node.setAttribute("class", "cms-category-tree__file");
    nodeWraperElement.onclick = fileNode_onclick;
  }

  function fileNode_onclick() {
    var path_str = getFilePathString(this);
    cat_root_ul.pathContainer.innerHTML = path_str;
    cat_root_ul.pathContainer.v.json.cat_path_str = path_str;
    if (typeof cmsOperatorLog === "function") {
      cmsOperatorLog(
        "video_category_changed",
        Object.assign(cmsVideoContext(cat_root_ul.pathContainer.v), {
          categoryPath: path_str,
        })
      );
    }
    cat_root_ul.remove();
  }

  var buttons = document.createElement("li");

  var addFile = document.createElement("span");
  addFile.setAttribute(
    "class",
    "cms-category-tree__add-file cms-icon-btn"
  );

  var addDir = document.createElement("span");
  addDir.setAttribute(
    "class",
    "cms-category-tree__add-folder cms-icon-btn"
  );

  var input = document.createElement("input");
  input.setAttribute("type", "text");
  input.setAttribute("style", "display:none");
  if (enable_edit) {
    buttons.appendChild(addFile);
    buttons.appendChild(addDir);
  }

  buttons.appendChild(input);
  ul.appendChild(buttons);

  /* Add File/Dir Buttons EventListeners */

  addFile.onclick = function () {
    this.setAttribute("style", "display:none");
    addDir.setAttribute("style", "display:none");
    input.value = "";
    input.setAttribute("placeholder", "File Name, Enter to confirm");
    input.setAttribute("style", "display:inline-block");
    input.setAttribute("data-inputType", "file");
    input.focus();
  };
  //
  addDir.onclick = function () {
    this.setAttribute("style", "display:none");
    addFile.setAttribute("style", "display:none");
    input.value = "";
    input.setAttribute("placeholder", "Folder Name, Enter to confirm");
    input.setAttribute("style", "display:inline-block");
    input.setAttribute("data-inputType", "dir");
    input.focus();
  };
  //
  input.onkeydown = function (e) {
    if (e.key == "Enter") {
      type = this.getAttribute("data-inputType");
      var node = document.createElement("li");
      if (type == "file") {
        node = document.createElement("li");
        addFileNode(node, this.value);
        addEditButtons(node);
        ul.insertBefore(node, buttons);
      } else if (type == "dir") {
        node.setAttribute("class", "cms-category-tree__folder");
        var caret = document.createElement("span");
        caret.setAttribute("class", "cms-category-tree__caret");
        caret.appendChild(document.createTextNode(this.value));
        node.appendChild(caret);
        ul.appendChild(node);
        var innerUl = document.createElement("ul");
        innerUl.setAttribute("class", "cms-category-tree__children");
        node.appendChild(innerUl);
        ul.insertBefore(node, buttons);
        do_cat_helper([], innerUl);
        toggleFolderView(caret);
      } else {
        throw "invalid type: " + type;
      }
      cat_to_json(cat_root_ul);
    } else if (e.key == "Escape") {
      this.setAttribute("style", "display:none");
    } else {
      return;
    }
    this.setAttribute("style", "display:none");
    addFile.setAttribute("style", "display:inline-block");
    addDir.setAttribute("style", "display:inline-block");
    this.value = "";
  };
  //
  input.addEventListener("focusout", function () {
    this.setAttribute("style", "display:none");
    addFile.setAttribute("style", "display:inline-block");
    addDir.setAttribute("style", "display:inline-block");
  });
}

function toggleFolderView(caret) {
  caret.addEventListener("click", function () {
    this.parentElement
      .querySelector(".cms-category-tree__children")
      .classList.toggle("cms-category-tree__children--open");
    this.classList.toggle("cms-category-tree__caret--expanded");
  });
}

function getFilePathString(node) {
  var x = node;
  var catPath = [];
  while (true) {
    x = x.parentNode;
    if (x.classList.contains("cms-category-tree__folder")) {
      catPath.unshift(
        x.getElementsByClassName("cms-category-tree__caret")[0].innerHTML
      );
    } else if (x == cat_root_ul) {
      break;
    }
  }
  catPath.push(node.innerHTML);
  return catPath.join("/");
}

/* Json utils */

function cat_to_json(ul) {
  var json = [];
  cat_to_json_helper(ul, json);
  var vson_str = JSON.stringify(json);
  _setCookie(cat_json_cookie_name, vson_str);
}

function cat_to_json_helper(ul, json) {
  for (var i = 0; i < ul.childNodes.length; i++) {
    var child = ul.childNodes[i];
    if (child.className == "cms-category-tree__file") {
      json.push(child.innerHTML);
    } else if (child.className == "cms-category-tree__folder") {
      var dir = {};
      dir.dname = child.getElementsByClassName("cms-category-tree__caret")[0]
        .innerHTML;
      var dir_content = [];
      cat_to_json_helper(
        child.getElementsByClassName("cms-category-tree__children")[0],
        dir_content
      );
      dir.content = dir_content;
      json.push(dir);
    }
  }
}

function _getCookie(cname) {
  var name = cname + "=";
  var decodedCookie = decodeURIComponent(document.cookie);
  var ca = decodedCookie.split(";");
  for (var i = 0; i < ca.length; i++) {
    var c = ca[i];
    while (c.charAt(0) == " ") {
      c = c.substring(1);
    }
    if (c.indexOf(name) == 0) {
      return c.substring(name.length, c.length);
    }
  }
  return "";
}

function _setCookie(cname, cvalue) {
  document.cookie = cname + "=" + cvalue;
  if (document.cookie.indexOf(cname + "=" + cvalue) == -1) {
    alert("cookie not set. but is: " + document.cookie);
  }
}
