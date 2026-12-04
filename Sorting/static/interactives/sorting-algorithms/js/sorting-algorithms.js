/* Adapted from the University of Canterbury Computer Science Field Guide.
 * Original code: MIT; see licenses/LICENCE. Local changes: browser-native
 * dependencies, scoped variables, accessible feedback. No build step required.
 */
(function () {
const dragula = window.dragula;
const urlParameters = { getUrlParameter: name => new URLSearchParams(location.search).get(name) };
const gettext = text => text;
const interpolate = (text, values) => text.replace(/%\(([^)]+)\)s/g, (_, key) => values[key]);

let indicator, leftImage, rightImage, fmts, s, element, resetRow;

// globals
var comparisons = 0;
var lastLeftImage;
var lastRightImage;
var emptyWeight = -1;
var dataType = null;
var boxCount = 8;
var drake;
var DATA_WEIGHTS = [];
var weightHintKeyHeld = false;
var suppressScaleClick = false;

$(document).ready(function() {
  if (urlParameters.getUrlParameter("peek") == "true") {
    $('#eyecons').removeClass('d-none');
  }
  dataType = urlParameters.getUrlParameter("data");
  if (dataType == "sorted" || dataType == "reverse") {
    $('#reshuffle-button').addClass('d-none');
  }

  createExtraWeightLabels();
  setBoxCount(Number(document.getElementById('box-count').value));
  var method = urlParameters.getUrlParameter("method");
  var button = document.getElementById('toggle-second-row');
  button.innerText = gettext("Show second row of boxes");
  if (method == "quick") {
    toggleSecondRow();
  }
});

/**
 * Defines dragging and button handlers
 * 
 * The dragging of an image is the dragging of a <div> that contains an image (or two if peeking)
 */
$(function() {
  $('#box-count').on('change', function() { setBoxCount(Number(this.value)); });
  $('#check-sorted-button').on('click', checkOrder);
  $('#toggle-second-row').on('click', toggleSecondRow);
  $('#reset-button').on('click', reset);
  $('#reshuffle-button').on('click', reshuffle);
  $('#eye-open').on('click', hidePeek);
  $('#eye-closed').on('click', showPeek);
  enableWeightShortcut();
  enableScaleClickShortcuts();
});

/** Hold A/D and click a box to move it to the left/right scale slot. */
function enableScaleClickShortcuts() {
  const heldKeys = new Set();
  const board = document.getElementById('sorting-algorithms-interactive');
  const shortcutKey = event => {
    if (event.code === 'KeyA' || event.key.toLowerCase() === 'a') return 'a';
    if (event.code === 'KeyD' || event.key.toLowerCase() === 'd') return 'd';
  };
  const clearKeys = () => heldKeys.clear();

  document.addEventListener('keydown', event => {
    const target = event.target;
    const typing = target instanceof Element && (target.closest('input, textarea') || target.isContentEditable);
    const playing = target === document.body || target === document.documentElement || board.contains(target);
    if (!playing || typing || event.ctrlKey || event.metaKey || event.altKey) return;
    const key = shortcutKey(event);
    if (!key) return;
    // Handle A/D exclusively during play, including repeated keydown events,
    // so the browser cannot also apply type-ahead or other default actions.
    event.preventDefault();
    if (!event.repeat) heldKeys.add(key);
  }, true);
  document.addEventListener('keyup', event => heldKeys.delete(shortcutKey(event)), true);
  window.addEventListener('blur', clearKeys);
  window.addEventListener('pagehide', clearKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearKeys();
  });

  // A completed drag can also produce a click. Only a fresh pointer press
  // may start another click shortcut, so dragging keeps its usual behavior.
  document.addEventListener('pointerdown', () => { suppressScaleClick = false; }, true);
  board.addEventListener('click', event => {
    if (event.button !== 0 || suppressScaleClick || !heldKeys.size) return;
    const box = event.target.closest('.sorting-box');
    if (!box || drake.dragging) return;
    // If both shortcuts are held, use the most recently pressed key.
    const side = Array.from(heldKeys).pop() === 'a' ? 'left' : 'right';
    const target = document.getElementById(side + '-weight-content');
    const source = box.parentElement;
    if (source === target) return;
    target.appendChild(box);
    if (target.children.length === 2) swap(box, target, source);
    document.getElementById('check-order-result-text-feedback').innerHTML = '<br>';
    compareWeights();
  });
}

/** Hold H to reveal weights without changing the optional peek setting. */
function enableWeightShortcut() {
  const isHintKey = event => event.code === 'KeyH' || event.key.toLowerCase() === 'h';
  const showHints = visible => document.body.classList.toggle('weight-shortcut-active', visible);
  const clearHints = () => {
    weightHintKeyHeld = false;
    showHints(false);
  };

  document.addEventListener('keydown', event => {
    if (isHintKey(event)) {
      const target = event.target;
      const typing = target instanceof Element && (target.closest('input, textarea') || target.isContentEditable);
      weightHintKeyHeld = !typing && !event.ctrlKey && !event.metaKey && !event.altKey;
    }
    showHints(weightHintKeyHeld && !event.ctrlKey && !event.metaKey && !event.altKey);
  }, true);
  document.addEventListener('keyup', event => {
    if (isHintKey(event)) weightHintKeyHeld = false;
    showHints(weightHintKeyHeld && !event.ctrlKey && !event.metaKey && !event.altKey);
  }, true);
  window.addEventListener('blur', clearHints);
  window.addEventListener('pagehide', clearHints);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHints();
  });
}

/** Starts a fresh round and rebuilds all rows for the selected box count. */
function setBoxCount(count) {
  hidePeek();
  if (drake) drake.destroy();
  boxCount = count === 16 ? 16 : 8;
  DATA_WEIGHTS = Array.from({length: boxCount}, (_, index) => index);
  document.getElementById('sorting-algorithms-interactive').classList.toggle('advanced-mode', boxCount === 16);
  document.getElementById('left-weight-content').replaceChildren();
  document.getElementById('right-weight-content').replaceChildren();

  const rowIds = [
    'sorting-algorithms-interactive-item-unsorted-row-1',
    'sorting-algorithms-interactive-item-unsorted-row-2',
    'sorting-algorithms-interactive-item-sorted-row'
  ];
  rowIds.forEach((id, rowIndex) => {
    const row = document.getElementById(id);
    const rowName = ['starting row', 'second workspace row', 'sorted row'][rowIndex];
    row.replaceChildren();
    for (let index = 0; index < boxCount; index++) {
      if (index > 0) row.appendChild(createRowMarker(index, rowName));
      const slot = document.createElement('div');
      slot.className = 'dashed-box square';
      if (rowIndex === 0) {
        const group = document.createElement('div');
        group.id = 'group-' + index;
        group.className = 'sorting-box';
        const image = document.createElement('img');
        image.id = 'img-' + index;
        image.className = 'box-img';
        image.alt = 'Box ' + (index + 1);
        image.src = index < 8
          ? 'static/img/interactives/colourful-box-images/square' + (index + 1) + '-256px.png'
          : 'static/interactives/sorting-algorithms/assets/box-' + (index + 1) + '.svg';
        group.appendChild(image);
        const weightHint = document.createElement('span');
        weightHint.className = 'box-weight-hint';
        group.appendChild(weightHint);
        slot.appendChild(group);
      }
      row.appendChild(slot);
    }
  });
  reshuffle();
  enableDragging();
}

/** Boundaries belong to positions in a row, so moving a box leaves them in place. */
function createRowMarker(index, rowName) {
  const marker = document.createElement('button');
  marker.type = 'button';
  marker.className = 'row-marker';
  marker.setAttribute('aria-label', 'Mark boundary between cells ' + index + ' and ' + (index + 1) + ' in the ' + rowName);
  marker.setAttribute('aria-pressed', 'false');
  marker.title = 'Toggle marking line between cells ' + index + ' and ' + (index + 1);
  marker.addEventListener('click', () => {
    marker.setAttribute('aria-pressed', String(marker.getAttribute('aria-pressed') !== 'true'));
  });
  return marker;
}

/** The original number images cover 1–8; vector labels cover 9–16. */
function createExtraWeightLabels() {
  const svgNS = 'http://www.w3.org/2000/svg';
  for (let weight = 9; weight <= 16; weight++) {
    const label = document.createElementNS(svgNS, 'svg');
    label.id = 'number-' + weight;
    label.classList.add('item-weight');
    label.setAttribute('viewBox', '0 0 100 100');
    label.setAttribute('aria-label', 'Weight ' + weight);
    const text = document.createElementNS(svgNS, 'text');
    text.setAttribute('x', '50');
    text.setAttribute('y', '54');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'middle');
    text.setAttribute('font-family', 'Arial, sans-serif');
    text.setAttribute('font-weight', 'bold');
    text.setAttribute('font-size', weight < 10 ? '80' : '65');
    text.textContent = weight;
    label.appendChild(text);
    document.getElementById('image-store').appendChild(label);
  }
}

function enableDragging() {
  var imageList = $('.dashed-box').toArray();
  drake = dragula(imageList);
  drake.on('drag', () => { suppressScaleClick = true; });
  drake.on('drop', (image, targetContainer, sourceContainer) => {
    // If an image is dragged on top of another image..
    if (targetContainer.children.length == 2) {
        swap(image, targetContainer, sourceContainer);
    }
    document.getElementById('check-order-result-text-feedback').innerHTML = "<br>";
    compareWeights();
  });
}

/**
 * Returns a shuffled copy of the given array, the result depends on the value of the global dataType
 */
function shuffle(array) {
  var clone = array.slice(0);
  if (dataType == "sorted") {
    return clone;
  } else if (dataType == "almost") {
    return slightShuffle(clone);
  } else if (dataType == "reverse") {
    return clone.reverse();
  } else /* random */ {
    return fisherYates(clone);
  }
}

/** 
 * Shuffle function adapted from https://bost.ocks.org/mike/shuffle
 */
function fisherYates(array) {
  var elementIndex = array.length;
  var randomIndex;
  var currentElement;

  while (elementIndex) {
    // Pick a remaining element
    randomIndex = Math.floor(Math.random() * elementIndex--);

    // And swap it with the current element
    currentElement = array[elementIndex];
    array[elementIndex] = array[randomIndex ];
    array[randomIndex ] = currentElement;
  }

  return array;
}

/**
 * Swaps a couple of numbers in array, so that it is nearly sorted, but not
 */
function slightShuffle(array) {
  var shuffles = 1;
  var swapA;
  var swapB;
  var temp;
  for (var i=0; i < shuffles; i++) {
    swapA = Math.floor(Math.random() * array.length);
    swapB = Math.floor(Math.random() * array.length);
    while (swapA == swapB) {
      // Probability of this taking a noticable amount of time is too small to worry about
      swapB = Math.floor(Math.random() * array.length);
    }
    temp = array[swapA];
    array[swapA] = array[swapB];
    array[swapB] = temp;
  }

  return array;
}

/**
 * Swaps the image in the target container and the image in the source container
 */
function swap(image, targetContainer, sourceContainer) {
  // Dragula may insert before or after the existing box. Find that box
  // explicitly so dropping on either half of an occupied slot swaps it.
  const temp = Array.from(targetContainer.children).find(child => child !== image);
  // image is original image in sourceContainer. Swap the images.
  targetContainer.appendChild(image);
  sourceContainer.appendChild(temp);
}

/**
 * Does the comparison between items in the two weight containers
 */
function compareWeights() {
  var leftWeight = getDataWeight($('#left-weight-content'));
  var rightWeight = getDataWeight($('#right-weight-content'));

  // check if left and right are empty
  if (leftWeight == emptyWeight && rightWeight == emptyWeight) {
    rotateIndicator('up');
  } else {
    if (leftWeight > rightWeight) { // left is heavier
      rotateIndicator('left');
    } else if (rightWeight > leftWeight) { // right is heavier
      rotateIndicator('right');
    }
    if (leftWeight != emptyWeight && rightWeight != emptyWeight) {
      countComparisons();
    }
  }
}

/**
 * Rotates the arrow appropriately
 */
function rotateIndicator(direction) {
  // point to the heaviest box
  indicator = document.getElementById('scale');
  if (direction == 'left') {
    indicator.classList.remove('point-up');
    indicator.classList.remove('point-right');
    indicator.classList.add('point-left');
  } else if (direction == 'up') {
    indicator.classList.remove('point-left');
    indicator.classList.remove('point-right');
    indicator.classList.add('point-up');
  } else { //right
    indicator.classList.remove('point-up');
    indicator.classList.remove('point-left');
    indicator.classList.add('point-right');
  }
}

/**
 * Increases the number of comparisons by 1 if it isn't the comparison made immediately previous
 */
function countComparisons() {
  leftImage = document.getElementById('left-weight-content').children[0];
  rightImage = document.getElementById('right-weight-content').children[0];
  if ((leftImage != lastLeftImage) || (rightImage != lastRightImage)) {
    comparisons += 1
    fmts = gettext("Number of comparisons: %(comparisons)s");
    s = interpolate(fmts, {comparisons: comparisons}, true);
    document.getElementById('comparison-counter-text').innerText = s;
    lastLeftImage = leftImage;
    lastRightImage = rightImage;
  }
}

/**
 * Displays a message depending on the order of images in the sorted image row
 */
function checkOrder() {
  var orderedBoxes = $('#sorting-algorithms-interactive-item-sorted-row').find('.box-img');
  if (orderedBoxes.length != boxCount) {
    s = gettext("You need to sort all the boxes before checking!");
    $('#check-order-result-text-feedback').html(s);
  } else {
    var sorted = true;
    for (var i = 0; i < orderedBoxes.length; i++) {
      element = orderedBoxes.eq(i);
      var weight = element.attr('data-weight');
      if (weight != i) {
        sorted = false;
      }
    }
    if (sorted) {
      s = colour(gettext("The boxes are in order, congratulations!"), true);
      $('#check-order-result-text-feedback').html(s);
    } else {
      s = colour(gettext("The boxes are not in order, try again!"), false);
      $('#check-order-result-text-feedback').html(s);
    }
  }
}

/**
 * Toggles the display of a second row of boxes, useful for quick/merge sort etc
 */
function toggleSecondRow() {
  var row = $('#sorting-algorithms-interactive-item-unsorted-row-2');
  var button = document.getElementById('toggle-second-row');
  row.toggleClass('d-flex');
  if (row.hasClass('d-flex')) {
    s = gettext("Hide second row of boxes");
  } else {
    s = gettext("Show second row of boxes");
    var imagesToMove = row.find('.sorting-box');
    var emptyBoxes = $('#sorting-algorithms-interactive-item-unsorted-row-1 > div:not(:has(*))');
    for (var i=0; i < imagesToMove.length; i++) {
      emptyBoxes.eq(i).append(imagesToMove.eq(i));
    }
  }
  button.innerText = s;
}

/**
 * Returns the weight associated with the given element (image)
 */
function getDataWeight($element) {
  var dataWeight = emptyWeight;
  // If the box is not empty
  var img = $element.find('.box-img');
  if (img.length > 0) {
    dataWeight = Number(img.eq(0).attr('data-weight'));
  }
  return dataWeight;
}

/**
 * Returns text, but included in a <span> element with class="correct" or "incorrect"
 * depending on the boolean isGood
 */
function colour(text, isGood) {
  return '<span class="' + ((isGood)? 'correct':'incorrect') + '">' + text + '</span>';
}

/**
 * Returns all images to their original locations, weights intact, and resets
 * the number of comparisons made
 */
function reset() {
  resetRow = $('#sorting-algorithms-interactive-item-unsorted-row-1').children('.dashed-box');
  for (var i=0; i < resetRow.length; i++) {
    $("#group-" + i).appendTo(resetRow.eq(i));
  }

  rotateIndicator('up');
  comparisons = 0;
  lastLeftImage = null;
  lastRightImage = null;
  var fmts = gettext("Number of comparisons: %(comparisons)s");
  var s = interpolate(fmts, {comparisons: comparisons}, true);
  document.getElementById('comparison-counter-text').innerText = s;
  $('#check-order-result-text-feedback').html('<br>');
  document.querySelectorAll('.row-marker').forEach(marker => marker.setAttribute('aria-pressed', 'false'));
}

/**
 * Returns all images to their original locations, weights reshuffled, and resets
 * the number of comparisons made
 */
function reshuffle() {
  // No point showing the new values, so make sure they're hidden
  $('#eye-open').trigger('click');

  reset();

  var imagesToSort = document.getElementsByClassName('box-img');
  var shuffledWeights = shuffle(DATA_WEIGHTS);
  for (var i = 0; i < imagesToSort.length; i++) {
    var image = imagesToSort[i];
    image.dataset.weight = shuffledWeights[i];
    image.parentElement.querySelector('.box-weight-hint').textContent = Number(image.dataset.weight) + 1;
  }
}

/**
 * Shows the values behind each sorting box
 */
function showPeek() {
  $('#eye-closed').addClass('d-none');
  $('#eye-open').removeClass('d-none');

  revealWeights();
}

/**
 * Hides the values behind each sorting box
 */
function hidePeek() {
  $('#eye-open').addClass('d-none');
  $('#eye-closed').removeClass('d-none');

  $('.item-weight').appendTo($('#image-store'));
  $('.box-img').css('opacity', '1');
}

/**
 * Reveals the value of the weight of each image
 */
function revealWeights() {
  var images = $('#sorting-algorithms-interactive').find('.box-img');
  var content;
  var image;
  var weight;
  for (var i=0; i < images.length; i++) {
    image = images.eq(i);
    content = image.parent();
    weight = image.attr('data-weight');
    content.prepend($('#number-' + (parseInt(weight) + 1)));
  }
  $('.box-img').css('opacity', '0.2');
}

})();
