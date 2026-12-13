module main

import vulpi.capabilities
import vulpi.runtime

fn test_build_app_headless_mock_backend() {
	mut backend := runtime.MockBackend{}
	perms := default_permissions('vulpi://app')
	mut app := build_app(backend, perms, 'vulpi://app')!
	app.run()!
	greeting := app.dispatch_command('app.greet', 'Vulpi')!
	assert greeting.contains('Hello, Vulpi!')
	info := app.dispatch_command('os.info', '')!
	assert info.contains('"os_name"')
	app.shutdown()!
	assert backend.created_count() == 1
	assert backend.destroyed_count() == 1
}

fn test_greet_capability_denied_without_grant() {
	mut backend := runtime.MockBackend{}
	perms := capabilities.new_permission_set()
	mut app := build_app(backend, perms, 'vulpi://app')!
	app.run()!
	defer {
		app.shutdown() or {}
	}
	app.dispatch_command('app.greet', 'Vulpi') or {
		assert err.msg().contains('capability denied')
		return
	}
	assert false, 'expected app.greet to be denied without capability grant'
}

fn test_os_info_capability_denied_without_grant() {
	mut backend := runtime.MockBackend{}
	perms := capabilities.new_permission_set()
	mut app := build_app(backend, perms, 'vulpi://app')!
	app.run()!
	defer {
		app.shutdown() or {}
	}
	app.dispatch_command('os.info', '') or {
		assert err.msg().contains('capability denied')
		return
	}
	assert false, 'expected os.info to be denied without capability grant'
}
