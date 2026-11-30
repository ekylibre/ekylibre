import { Controller } from '@hotwired/stimulus';
import { cable } from 'lib/cable';
import { hide, toggle } from 'lib/dom';
import { notify, setup as setupNotifications } from 'services/notification';
import { ajax } from 'services/ajax';

// Main channel of the user (data-main-channel-account-value): ends the update
// jobs spinners and refreshes the notifications menu, with a browser
// notification for each unread one (former channels/main.js)
let notificationsSetUp = false;

function template(notification) {
    const link = document.createElement('a');
    link.className = 'notifications-menu__item';
    link.href = notification.url;
    const item = document.createElement('div');
    item.className = 'notification';
    item.dataset.id = notification.id;
    const state = document.createElement('div');
    state.className = 'notification__state text-center';
    const icon = document.createElement('i');
    icon.className = `icon ${notification.icon || ''}`.trim();
    state.append(icon);
    const message = document.createElement('div');
    message.className = 'notification__message';
    message.innerHTML = notification.message;
    const time = document.createElement('div');
    time.className = 'notification__time';
    time.textContent = notification.time;
    item.append(state, message, time);
    link.append(item);
    return link;
}

export default class extends Controller {
    static values = { account: String };

    connect() {
        if (!notificationsSetUp) {
            notificationsSetUp = true;
            setupNotifications({ icon: window.EkylibreAssets['icon/ipad.png'] }).catch(() => {});
        }
        const { consumer, subscriptions } = cable();
        if (subscriptions.MainChannel || subscriptions.MainChannelPending) return;
        subscriptions.MainChannelPending = true;
        consumer.subscriptions.create({ channel: 'MainChannel', roomId: this.accountValue }, {
            received: (data) => {
                if (data.event === 'update_job_over') {
                    document.querySelectorAll('.update-job').forEach((button) => button.removeAttribute('disabled'));
                    hide(document.querySelectorAll('.bqspinner'));
                } else if (data.event === 'new_notification') {
                    this.updateNotifications();
                }
            },
            connected() {
                subscriptions.MainChannel = this;
            },
        });
    }

    updateNotifications() {
        ajax.json({ url: '/backend/notifications/unread' }).then((data) => {
            const counters = document.querySelectorAll('.notifications-btn__counter');
            const placeholders = document.querySelectorAll('.notifications-menu__placeholder');
            counters.forEach((counter) => {
                counter.classList.remove('notifications-btn__counter--animated');
                counter.classList.toggle('notifications-btn__counter--with-notifications', data.total_count > 0);
                counter.textContent = data.total_count > 0 ? data.total_count : '';
            });
            toggle(placeholders, data.total_count <= 0);
            const displayed = [...document.querySelectorAll('.notification')].map((notification) => parseInt(notification.dataset.id, 10));
            if (data.unread_notifs.some((notification) => !displayed.includes(notification.id))) {
                counters.forEach((counter) => counter.classList.add('notifications-btn__counter--animated'));
                window.setTimeout(() => counters.forEach((counter) => counter.classList.remove('notifications-btn__counter--animated')), 2500);
            }
            document.querySelectorAll('.notifications-menu__item').forEach((item) => item.remove());
            data.unread_notifs.forEach((notification) => notify(notification));
            placeholders.forEach((placeholder) => placeholder.after(...data.unread_notifs.map(template).reverse()));
        }).catch(() => console.log('unable to display latest notification'));
    }
}
