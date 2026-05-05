export class PagesConfig {
    static readonly HOME = "/"
    static readonly TESTS = "/test"
    static readonly SUBJECTS = "/subjects"
    static readonly LOGIN = "/login"

    static SUBJECT_DETAILS(slug: string) {
        return `/subjects/${slug}`
    }
}