// Converted from a classic script: top-level declarations stay global
// Action Cable provides the framework to deal with WebSockets in Rails.
// You can generate new channels where WebSocket features live using the rails generate channel command.
//
//= require action_cable
//= require_self
//= require_tree .

if (!window.cable) {
    window.cable = {}
    window.cable.consumer = ActionCable.createConsumer();
    window.cable.subscriptions = {};
}
