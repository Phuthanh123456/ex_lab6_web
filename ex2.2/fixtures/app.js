/* global document */
const form = document.querySelector('form');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  document.querySelector('#status').textContent = 'Study topic saved.';
});
